import "server-only";

import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { cache } from "react";
import { getSupabaseConfig } from "./config";

export interface CurrentUser {
  id: string;
  email: string | null;
}

export async function createSupabaseReadClient(): Promise<SupabaseClient | null> {
  const config = getSupabaseConfig();
  if (!config) {
    return null;
  }

  const cookieStore = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
    },
  });
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const client = await createSupabaseReadClient();
  if (!client) {
    return null;
  }

  const { data, error } = await client.auth.getUser();
  if (error || !data.user) {
    return null;
  }

  return { id: data.user.id, email: data.user.email ?? null };
});
