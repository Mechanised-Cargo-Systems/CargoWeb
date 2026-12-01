import type { User } from "@supabase/supabase-js";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { currentUserIsAdmin } from "@/lib/data/admin";
import type { ActionResult } from "@/app/portal/actions";

/**
 * Server-action auth guards.
 *
 * Every mutation needs the same preamble: confirm the portal is configured,
 * build the Supabase client, read + validate the user, and (for admin actions)
 * check the role. Done inline, each of those awaits is an unguarded throw site —
 * a Supabase/network hiccup there escapes the action and hits the app error
 * boundary (the exact failure class behind the recent production Oops). These
 * helpers centralise the preamble AND wrap it so any failure degrades to a typed
 * {ok:false} the UI can show, never a crash.
 *
 * Usage:
 *   const auth = await requireUser();
 *   if (!auth.ok) return auth;
 *   const { user, supabase } = auth.data;
 */

type SupabaseServer = Awaited<ReturnType<typeof createClient>>;
export type AuthedContext = { user: User; supabase: SupabaseServer };

export async function requireUser(): Promise<ActionResult<AuthedContext>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: { message: "Portal isn't configured yet." } };
  }
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      return { ok: false, error: { message: "You're signed out. Please sign in again." } };
    }
    return { ok: true, data: { user: data.user, supabase } };
  } catch (error) {
    console.error("[guards.requireUser]", error);
    return { ok: false, error: { message: "Couldn't verify your session. Please try again." } };
  }
}

export async function requireAdmin(): Promise<ActionResult<AuthedContext>> {
  const base = await requireUser();
  if (!base.ok) return base;
  try {
    if (!(await currentUserIsAdmin())) {
      return { ok: false, error: { message: "Admin access required." } };
    }
  } catch (error) {
    console.error("[guards.requireAdmin]", error);
    return { ok: false, error: { message: "Couldn't verify admin access. Please try again." } };
  }
  return base;
}
