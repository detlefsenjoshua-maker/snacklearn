import { connection, NextResponse, type NextRequest } from "next/server";
import { SupabaseRepository } from "@/lib/server/supabase-repository";
import { parseAppState } from "@/lib/state-codec";
import type { AppState } from "@/lib/types";
import {
  getSupabaseRouteContext,
  type SupabaseRouteContext,
} from "@/lib/supabase/route-client";

const MAX_STATE_BYTES = 1_000_000;

function json(
  context: SupabaseRouteContext,
  body: unknown,
  status = 200
): NextResponse {
  return context.applyCookies(NextResponse.json(body, { status }));
}

async function routeContext(request: NextRequest): Promise<SupabaseRouteContext> {
  await connection();
  return getSupabaseRouteContext(request);
}

export async function GET(request: NextRequest) {
  const context = await routeContext(request);
  if (!context.configured) {
    return json(context, { error: "Supabase ist noch nicht konfiguriert." }, 503);
  }

  const client = context.client;
  if (!context.user || !client) {
    return json(context, { error: "Nicht authentifiziert." }, 401);
  }

  try {
    const state = await new SupabaseRepository(client).read();
    return json(context, { state });
  } catch {
    return json(context, { error: "Der Datenstand konnte nicht geladen werden." }, 500);
  }
}

export async function PUT(request: NextRequest) {
  const context = await routeContext(request);
  if (!context.configured) {
    return json(context, { error: "Supabase ist noch nicht konfiguriert." }, 503);
  }

  const client = context.client;
  if (!context.user || !client) {
    return json(context, { error: "Nicht authentifiziert." }, 401);
  }

  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_STATE_BYTES) {
    return json(context, { error: "Der Datenstand ist zu groß." }, 413);
  }

  let state: AppState;
  try {
    state = parseAppState(raw);
  } catch (error) {
    return json(
      context,
      {
        error:
          error instanceof Error
            ? error.message
            : "Der Datenstand ist ungültig.",
      },
      400
    );
  }

  try {
    await new SupabaseRepository(client).write(state);
    return json(context, { state });
  } catch {
    return json(context, { error: "Der Datenstand konnte nicht gespeichert werden." }, 500);
  }
}
