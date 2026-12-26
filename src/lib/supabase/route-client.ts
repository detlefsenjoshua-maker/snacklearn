import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "./config";

interface PendingCookie {
  name: string;
  value: string;
  options: CookieOptions;
}

export interface SupabaseRouteContext {
  client: SupabaseClient | null;
  user: User | null;
  configured: boolean;
  applyCookies: (response: NextResponse) => NextResponse;
}

export async function getSupabaseRouteContext(
  request: NextRequest
): Promise<SupabaseRouteContext> {
  const config = getSupabaseConfig();
  const pendingCookies: PendingCookie[] = [];
  const pendingHeaders: Record<string, string> = {};

  const applyCookies = (response: NextResponse): NextResponse => {
    for (const { name, value, options } of pendingCookies) {
      response.cookies.set(name, value, options);
    }
    for (const [key, value] of Object.entries(pendingHeaders)) {
      response.headers.set(key, value);
    }
    return response;
  };

  if (!config) {
    return { client: null, user: null, configured: false, applyCookies };
  }

  const client = createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        pendingCookies.push(...cookiesToSet);
        Object.assign(pendingHeaders, headers);
      },
    },
  });
  const { data, error } = await client.auth.getUser();

  return {
    client,
    user: error ? null : data.user,
    configured: true,
    applyCookies,
  };
}
