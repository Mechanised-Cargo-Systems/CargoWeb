import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Database } from "./types";

/**
 * True iff both Supabase public env vars are set. Lets pages render a helpful
 * "portal not yet configured" screen in a half-provisioned environment
 * (fresh clone, forgotten `.env.local`) instead of throwing a 500 at the user.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

/**
 * Supabase client for Server Components, Route Handlers, and Server Actions.
 * Reads cookies via Next's `cookies()` and writes refreshed session cookies
 * when Supabase rotates them — the middleware already ran once per request,
 * so most calls just read; writes happen on sign-in / sign-out / token refresh.
 *
 * NEVER use this client's `auth.admin.*` surface here — this uses the anon
 * key which respects RLS. For privileged backend work (seeding admins,
 * cron jobs) build a separate client with the service-role key, isolated to
 * server-only modules that never ship to the browser.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Server Components can't mutate cookies — ignore. The middleware
            // writes the refreshed cookie before the response reaches the
            // browser, so the next request will have it.
          }
        },
      },
    },
  );
}

/**
 * Request-scoped, deduplicated current-user read.
 *
 * `auth.getUser()` is a JWT-validating round-trip to GoTrue — the audit found
 * it running ~4x per authenticated navigation (middleware + layout + page +
 * data helpers). React `cache()` collapses all getUser() reads within a single
 * render pass to one network call; prefer this over `createClient().auth
 * .getUser()` anywhere you only need the current user. Returns the user or null.
 */
export const getCachedUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user;
});

/**
 * Service-role client for privileged backend tasks. Bypasses RLS — use ONLY
 * from server-only code where you've already authorized the caller yourself
 * (e.g. an admin action gated by a role check, or a webhook with a verified
 * signature). Never from a client component, never from an unauthenticated
 * route handler.
 */
export function createAdminClient() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is required for the admin client.");
  }
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      cookies: { getAll: () => [], setAll: () => {} },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}
