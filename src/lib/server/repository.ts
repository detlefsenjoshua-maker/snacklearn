import type { AppState } from "../types";

export interface AppRepository {
  read(): Promise<AppState | null>;
  write(state: AppState): Promise<void>;
}
