import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { AppState } from "../types";
import { parseAppState, serializeAppState } from "../state-codec";
import type { AppRepository } from "./repository";

export class LocalJsonRepository implements AppRepository {
  private readonly filePath: string;

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  async read(): Promise<AppState | null> {
    try {
      return parseAppState(await readFile(this.filePath, "utf8"));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return null;
      }
      throw error;
    }
  }

  async write(state: AppState): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });
    const temporaryPath = `${this.filePath}.${randomUUID()}.tmp`;
    await writeFile(temporaryPath, serializeAppState(state), "utf8");
    await rename(temporaryPath, this.filePath);
  }
}
