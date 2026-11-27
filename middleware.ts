import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

/**
 * Refreshes the Supabase session cookie on every request and enforces the
 * portal auth gate. Kept scoped with `matcher` so static assets, images, and
 * public marketing pages don't pay the auth round-trip.
 *
 * Pattern logic: run on anything under /portal, plus the auth callback
 * routes, plus the API endpoints the portal itself talks to. Skip Next's
 * internals and anything with a file extension (images, fonts, manifests).
 */
export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths EXCEPT:
     *   _next/static       Next's static assets
     *   _next/image        Image optimizer
     *   favicon.ico, icon.svg
     *   anything with a file extension (served from /public)
     */
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\..*).*)",
  ],
};
