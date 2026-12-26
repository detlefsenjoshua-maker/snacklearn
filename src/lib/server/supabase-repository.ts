import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppState } from "../types";
import { parseAppState, serializeAppState } from "../state-codec";
import type { AppRepository } from "./repository";

export class SupabaseRepository implements AppRepository {
  private readonly client: SupabaseClient;

  constructor(client: SupabaseClient) {
    this.client = client;
  }

  private async requireUserId(): Promise<string> {
    const { data, error } = await this.client.auth.getUser();
    if (error || !data.user) {
      throw new Error("Für diesen Zugriff ist eine gültige Supabase-Session erforderlich.");
    }
    return data.user.id;
  }

  async read(): Promise<AppState | null> {
    const userId = await this.requireUserId();
    const { data, error } = await this.client
      .from("app_states")
      .select("state")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      throw new Error("Der Snacklearn-Datenstand konnte nicht geladen werden.");
    }
    if (!data) {
      return null;
    }

    return parseAppState(JSON.stringify((data as { state: unknown }).state));
  }

  async write(state: AppState): Promise<void> {
    const userId = await this.requireUserId();
    const envelope = JSON.parse(serializeAppState(state)) as unknown;
    const { error } = await this.client.from("app_states").upsert(
      {
        user_id: userId,
        state: envelope,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );

    if (error) {
      throw new Error("Der Snacklearn-Datenstand konnte nicht gespeichert werden.");
    }
  }
}
