import type { AppState } from "./types";
import { parseAppState, serializeAppState } from "./state-codec";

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
