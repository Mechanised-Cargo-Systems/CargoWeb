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
  // Scoped to the portal only. The session refresh + auth gate are needed
  // nowhere else, so running them on every marketing page and API route just
  // added a GoTrue round-trip to public traffic (audit finding). The portal
  // auth callback and portal API live under these prefixes too.
  matcher: ["/portal/:path*", "/api/portal/:path*"],
};
