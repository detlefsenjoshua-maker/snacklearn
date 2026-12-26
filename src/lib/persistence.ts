import type { AppState, FullBackupDocument } from "./types";
import { getDocument, saveDocument } from "./documents/document-storage";
import {
  base64ToBytes,
  bytesToBase64,
  parseAppState,
  parseFullBackup,
  serializeAppState,
  serializeFullBackup,
} from "./state-codec";

export type BackupKind = "full" | "metadata";

export interface RestoredAppState {
  state: AppState;
  missingDocuments: number;
  restoredDocuments: number;
  backupKind: BackupKind;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function downloadAppState(state: AppState): void {
  const blob = new Blob([serializeAppState(state)], { type: "application/json" });
  downloadBlob(blob, `snacklearn-backup-${new Date().toISOString().slice(0, 10)}.json`);
}

function needsStoredDocument(file: AppState["files"][number]): boolean {
  return Boolean(
    file.originalFileAvailable ||
    file.textStorage === "indexeddb" ||
    file.textStorage === "memory"
  );
}

async function collectFullBackupDocuments(state: AppState): Promise<FullBackupDocument[]> {
  const groups = [
    { profileId: state.activeProfileId ?? "local", files: state.files },
    ...Object.entries(state.profileData ?? {}).map(([profileId, data]) => ({
      profileId,
      files: data.files,
    })),
  ];
  const documents: FullBackupDocument[] = [];
  for (const group of groups) {
    for (const file of group.files) {
      if (!needsStoredDocument(file)) continue;
      const stored = await getDocument(file.id, group.profileId);
      if (!stored) {
        throw new Error(`Für „${file.name}“ wurde kein Original und Volltext gefunden. Das Vollbackup wurde abgebrochen.`);
      }
      const bytes = new Uint8Array(await stored.file.arrayBuffer());
      if (bytes.byteLength !== file.size) {
        throw new Error(`Die Bytegröße von „${file.name}“ weicht von den Metadaten ab. Das Vollbackup wurde abgebrochen.`);
      }
      documents.push({
        profileId: group.profileId,
        documentId: file.id,
        name: file.name,
        type: stored.file.type || file.type,
        size: bytes.byteLength,
        dataBase64: bytesToBase64(bytes),
        text: stored.text,
        updatedAt: stored.updatedAt,
      });
    }
  }
  return documents;
}

export async function createFullBackup(state: AppState): Promise<string> {
  return serializeFullBackup(state, await collectFullBackupDocuments(state));
}

export async function downloadFullBackup(state: AppState): Promise<void> {
  const backup = await createFullBackup(state);
  const blob = new Blob([backup], { type: "application/json" });
  downloadBlob(blob, `snacklearn-vollbackup-${new Date().toISOString().slice(0, 10)}.json`);
}

export async function readAppStateFile(file: File): Promise<AppState> {
  return parseAppState(await file.text());
}

function backupKindFromText(input: string): BackupKind {
  let decoded: unknown;
  try {
    decoded = JSON.parse(input) as unknown;
  } catch {
    throw new Error("Die Datei enthält kein gültiges JSON.");
  }
  return isRecord(decoded) && decoded.format === "snacklearn-full-backup"
    ? "full"
    : "metadata";
}

export async function readBackupKind(file: File): Promise<BackupKind> {
  const input = await file.text();
  const kind = backupKindFromText(input);
  if (kind === "full") {
    parseFullBackup(input);
  } else {
    parseAppState(input);
  }
  return kind;
}

async function restoreProfileFiles(files: AppState["files"], profileId: string) {
  const restoredFiles = await Promise.all(
    files.map(async (uploadedFile) => {
      if (!needsStoredDocument(uploadedFile)) return { file: uploadedFile, missing: false };
      const stored = await getDocument(uploadedFile.id, profileId);
      if (stored) return { file: uploadedFile, missing: false };
      return {
        file: {
          ...uploadedFile,
          textStorage: "localStorage" as const,
          originalFileAvailable: false,
        },
        missing: true,
      };
    })
  );
  return {
    files: restoredFiles.map((result) => result.file),
    missingDocuments: restoredFiles.filter((result) => result.missing).length,
  };
}

async function restoreLegacyAppState(input: string): Promise<RestoredAppState> {
  const state = parseAppState(input);
  const profileEntries = Object.entries(state.profileData ?? {});
  const [active, ...inactive] = await Promise.all([
    restoreProfileFiles(state.files, state.activeProfileId ?? "local"),
    ...profileEntries.map(([profileId, data]) => restoreProfileFiles(data.files, profileId)),
  ]);
  const profileData = Object.fromEntries(
    profileEntries.map(([profileId, data], index) => [
      profileId,
      { ...data, files: inactive[index].files },
    ])
  );
  return {
    state: { ...state, files: active.files, profileData },
    missingDocuments: [active, ...inactive].reduce(
      (total, result) => total + result.missingDocuments,
      0
    ),
    restoredDocuments: 0,
    backupKind: "metadata",
  };
}

async function restoreFullBackup(input: string): Promise<RestoredAppState> {
  const backup = parseFullBackup(input);
  for (const backupDocument of backup.documents) {
    const bytes = base64ToBytes(backupDocument.dataBase64);
    await saveDocument(
      backupDocument.documentId,
      new Blob([bytes], { type: backupDocument.type }),
      backupDocument.text,
      backupDocument.profileId,
      backupDocument.updatedAt
    );
  }
  return {
    state: backup.state,
    missingDocuments: 0,
    restoredDocuments: backup.documents.length,
    backupKind: "full",
  };
}

export async function restoreAppStateFile(file: File): Promise<RestoredAppState> {
  const input = await file.text();
  return backupKindFromText(input) === "full"
    ? restoreFullBackup(input)
    : restoreLegacyAppState(input);
}
