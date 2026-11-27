import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./types";

/**
 * Supabase client for Client Components. Reads session cookies set by the
 * server/middleware pair, so the user state matches what the server already
 * rendered — no hydration mismatch, no extra auth round-trip on first paint.
 *
 * Always import from "@/lib/supabase/client" in `"use client"` files;
 * server components use `@/lib/supabase/server` instead.
 */
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
