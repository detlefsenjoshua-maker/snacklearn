import type { AppState, DocumentStorageKind, UploadedFile } from "../types";

const DATABASE_NAME = "snacklearn-documents";
const DATABASE_VERSION = 1;
const STORE_NAME = "documents";

export const DOCUMENT_PREVIEW_CHARACTERS = 5000;

export interface StoredDocument {
  id: string;
  documentId?: string;
  profileId?: string;
  file: Blob;
  text: string;
  updatedAt: string;
}

export function documentStorageKey(id: string, profileId = "local"): string {
  return profileId === "local" ? id : `${profileId}:${id}`;
}

const memoryDocuments = new Map<string, StoredDocument>();
let databasePromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (databasePromise) return databasePromise;

  databasePromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("IndexedDB konnte nicht geöffnet werden."));
    request.onblocked = () =>
      reject(new Error("IndexedDB ist durch einen anderen Tab blockiert."));
  });

  return databasePromise;
}

async function runRequest<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const database = await openDatabase();
  return new Promise<T>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, mode);
    const request = operation(transaction.objectStore(STORE_NAME));
    request.onerror = () =>
      reject(request.error ?? new Error("Der Dokumentenspeicher konnte nicht gelesen werden."));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("Die Dokumententransaktion wurde abgebrochen."));
  });
}

export async function saveDocument(
  id: string,
  file: Blob,
  text: string,
  profileId = "local",
  updatedAt?: string
): Promise<DocumentStorageKind> {
  const key = documentStorageKey(id, profileId);
  const record: StoredDocument = {
    id: key,
    documentId: id,
    profileId,
    file,
    text,
    updatedAt: updatedAt ?? new Date().toISOString(),
  };

  if (typeof indexedDB === "undefined") {
    memoryDocuments.set(key, record);
    return "memory";
  }

  await runRequest("readwrite", (store) => store.put(record));
  return "indexeddb";
}

export async function getDocument(
  id: string,
  profileId = "local"
): Promise<StoredDocument | null> {
  const key = documentStorageKey(id, profileId);
  if (typeof indexedDB === "undefined") {
    return memoryDocuments.get(key) ?? null;
  }
  const record = await runRequest("readonly", (store) => store.get(key));
  return (record as StoredDocument | undefined) ?? null;
}

export async function getDocumentText(
  id: string,
  profileId = "local"
): Promise<string | null> {
  const record = await getDocument(id, profileId);
  return record?.text ?? null;
}

export async function deleteDocument(id: string, profileId = "local"): Promise<void> {
  const key = documentStorageKey(id, profileId);
  memoryDocuments.delete(key);
  if (typeof indexedDB === "undefined") return;
  await runRequest("readwrite", (store) => store.delete(key));
}

interface DocumentReference {
  id: string;
  profileId: string;
  file: UploadedFile;
}

function needsStoredDocument(file: UploadedFile): boolean {
  return Boolean(
    file.originalFileAvailable ||
    file.textStorage === "indexeddb" ||
    file.textStorage === "memory"
  );
}

function documentReferences(state: AppState): DocumentReference[] {
  return [
    {
      profileId: state.activeProfileId ?? "local",
      files: state.files,
    },
    ...Object.entries(state.profileData ?? {}).map(([profileId, data]) => ({
      profileId,
      files: data.files,
    })),
  ].flatMap((group) =>
    group.files.map((file) => ({ id: file.id, profileId: group.profileId, file }))
  );
}

export function hasDocumentReference(
  state: AppState,
  id: string,
  profileId: string
): boolean {
  return documentReferences(state).some(
    (reference) => reference.id === id && reference.profileId === profileId
  );
}

function documentSignature(state: AppState): Map<string, string> {
  return new Map(
    documentReferences(state).map((reference) => {
      const file = reference.file;
      return [
        documentStorageKey(reference.id, reference.profileId),
        JSON.stringify([
          file.name,
          file.type,
          file.size,
          file.uploadedAt,
          file.status,
          file.subjectId ?? null,
          file.kind ?? null,
          file.extractedText ?? null,
          file.pageCount ?? null,
          file.textTruncated ?? null,
          file.textStorage ?? null,
          file.originalFileAvailable ?? null,
          file.errorMessage ?? null,
        ]),
      ];
    })
  );
}

export function hasDocumentConflict(left: AppState, right: AppState): boolean {
  const leftDocuments = documentSignature(left);
  const rightDocuments = documentSignature(right);
  return (
    leftDocuments.size !== rightDocuments.size ||
    [...leftDocuments].some(([key, signature]) => rightDocuments.get(key) !== signature)
  );
}

export async function cleanupUnreferencedDocuments(
  previousState: AppState,
  nextState: AppState
): Promise<number> {
  const retained = new Set(
    documentReferences(nextState)
      .filter((reference) => needsStoredDocument(reference.file))
      .map((reference) => documentStorageKey(reference.id, reference.profileId))
  );
  const obsolete = new Map(
    documentReferences(previousState)
      .map((reference) => [
        documentStorageKey(reference.id, reference.profileId),
        reference,
      ])
  );
  const removed = [...obsolete.values()].filter(
    (reference) => !retained.has(documentStorageKey(reference.id, reference.profileId))
  );
  await Promise.all(
    removed.map((reference) => deleteDocument(reference.id, reference.profileId))
  );
  return removed.length;
}
