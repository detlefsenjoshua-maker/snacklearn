import type { DocumentStorageKind } from "../types";

const DATABASE_NAME = "snacklearn-documents";
const DATABASE_VERSION = 1;
const STORE_NAME = "documents";

export const DOCUMENT_PREVIEW_CHARACTERS = 5000;

export interface StoredDocument {
  id: string;
  file: Blob;
  text: string;
  updatedAt: string;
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
  text: string
): Promise<DocumentStorageKind> {
  const record: StoredDocument = {
    id,
    file,
    text,
    updatedAt: new Date().toISOString(),
  };

  if (typeof indexedDB === "undefined") {
    memoryDocuments.set(id, record);
    return "memory";
  }

  await runRequest("readwrite", (store) => store.put(record));
  return "indexeddb";
}

export async function getDocument(id: string): Promise<StoredDocument | null> {
  if (typeof indexedDB === "undefined") {
    return memoryDocuments.get(id) ?? null;
  }
  const record = await runRequest("readonly", (store) => store.get(id));
  return (record as StoredDocument | undefined) ?? null;
}

export async function getDocumentText(id: string): Promise<string | null> {
  const record = await getDocument(id);
  return record?.text ?? null;
}

export async function deleteDocument(id: string): Promise<void> {
  memoryDocuments.delete(id);
  if (typeof indexedDB === "undefined") return;
  await runRequest("readwrite", (store) => store.delete(id));
}
