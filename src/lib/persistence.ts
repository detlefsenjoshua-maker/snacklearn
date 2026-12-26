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

async function restoreProfileFiles(files: AppState["files"], profileId: string) {
  const restoredFiles = await Promise.all(
    files.map(async (uploadedFile) => {
      const needsDocument =
        uploadedFile.originalFileAvailable ||
        uploadedFile.textStorage === "indexeddb" ||
        uploadedFile.textStorage === "memory";
      if (!needsDocument) return { file: uploadedFile, missing: false };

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

export async function restoreAppStateFile(file: File): Promise<RestoredAppState> {
  const state = await readAppStateFile(file);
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
  };
}
