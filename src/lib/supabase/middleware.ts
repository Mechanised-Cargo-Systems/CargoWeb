import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "./types";

/**
 * Called once per request from the root middleware.ts. Refreshes the Supabase
 * session cookie if it's about to expire and forwards it on the response, so
 * every Server Component downstream sees a valid session without each one
 * having to refresh independently.
 *
 * Also enforces the portal auth gate: unauthenticated users hitting /portal/*
 * are redirected to /portal (the sign-in landing) — except the sign-in page
 * itself and the auth callback.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const response = NextResponse.next({ request });

  // Half-provisioned environment (no Supabase env vars yet): don't 500 at the
  // middleware boundary — let the page render its "not configured" notice.
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return response;
  }

  try {
    let writeableResponse = response;
    const supabase = createServerClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
            writeableResponse = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }) => writeableResponse.cookies.set(name, value, options));
          },
        },
      },
    );

    // `getUser` validates the JWT against Supabase — safer than getSession on
    // the server, which trusts the cookie without round-tripping.
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { pathname } = request.nextUrl;

    // Pages inside the portal that don't need a session: the landing/sign-in
    // page and the auth callback that handles the magic-link verification.
    const isPublicPortalPath =
      pathname === "/portal" ||
      pathname === "/portal/sign-in" ||
      pathname.startsWith("/portal/auth/");

    if (pathname.startsWith("/portal") && !isPublicPortalPath && !user) {
      const signIn = request.nextUrl.clone();
      signIn.pathname = "/portal";
      // Preserve the attempted destination so sign-in can bounce the user back.
      signIn.searchParams.set("next", pathname + request.nextUrl.search);
      // Carry forward any refreshed session cookies onto the redirect.
      const redirectResponse = NextResponse.redirect(signIn);
      writeableResponse.cookies.getAll().forEach((c) => redirectResponse.cookies.set(c));
      return redirectResponse;
    }

    // Authenticated users visiting the sign-in landing go straight to the dashboard.
    if (pathname === "/portal" && user) {
      const dashboard = request.nextUrl.clone();
      dashboard.pathname = "/portal/dashboard";
      dashboard.search = "";
      const redirectResponse = NextResponse.redirect(dashboard);
      writeableResponse.cookies.getAll().forEach((c) => redirectResponse.cookies.set(c));
      return redirectResponse;
    }

    return writeableResponse;
  } catch (error) {
    // A Supabase/network throw must never 500 every matched route. Fail open:
    // the authenticated layout re-reads the user (redirecting if absent) and
    // RLS gates every row, so skipping the middleware gate here degrades safely
    // instead of taking the site down. console.error is captured by Sentry.
    console.error("[middleware.updateSession]", error);
    return response;
  }
}
