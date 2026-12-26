import type { AppState } from "./types";
import { getDocument } from "./documents/document-storage";
import { parseAppState, serializeAppState } from "./state-codec";

export interface RestoredAppState {
  state: AppState;
  missingDocuments: number;
}

export function downloadAppState(state: AppState): void {
  const blob = new Blob([serializeAppState(state)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `snacklearn-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function readAppStateFile(file: File): Promise<AppState> {
  return parseAppState(await file.text());
}

export async function restoreAppStateFile(file: File): Promise<RestoredAppState> {
  const state = await readAppStateFile(file);
  const restoredFiles = await Promise.all(
    state.files.map(async (uploadedFile) => {
      const needsDocument =
        uploadedFile.originalFileAvailable ||
        uploadedFile.textStorage === "indexeddb" ||
        uploadedFile.textStorage === "memory";
      if (!needsDocument) return { file: uploadedFile, missing: false };

      const stored = await getDocument(uploadedFile.id);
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
    state: { ...state, files: restoredFiles.map((result) => result.file) },
    missingDocuments: restoredFiles.filter((result) => result.missing).length,
  };
}
