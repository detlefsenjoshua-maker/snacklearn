import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseRouteContext } from "@/lib/supabase/route-client";

export async function proxy(request: NextRequest) {
  const context = await getSupabaseRouteContext(request);
  return context.applyCookies(NextResponse.next({ request }));
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
