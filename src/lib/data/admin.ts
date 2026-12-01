import { createClient, createAdminClient } from "@/lib/supabase/server";
import { ACTIVE_STATUSES, type RequestRow } from "@/lib/data/requests";

/**
 * Admin-only data access. Reads go through the user's client because admin
 * RLS policies already grant them full visibility — no need for the
 * service-role unless we're specifically bypassing per-user scoping.
 */

/** True iff the current viewer's profile.role is 'admin'. One call site: the
 *  layout gate for /portal/admin. */
export async function currentUserIsAdmin(): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("is_admin");
  if (error) {
    console.error("[admin.is_admin]", error.message);
    return false;
  }
  return Boolean(data);
}

/** All inbound requests across all users. Admins only (enforced by RLS). */
export async function listAdminInbox(filter: "unassigned" | "mine" | "all" = "unassigned", adminUserId?: string): Promise<RequestRow[]> {
  const supabase = await createClient();
  let query = supabase
    .from("requests")
    .select("*")
    .in("status", ACTIVE_STATUSES)
    .order("updated_at", { ascending: false });
  if (filter === "unassigned") query = query.is("assigned_to", null);
  if (filter === "mine" && adminUserId) query = query.eq("assigned_to", adminUserId);
  const { data, error } = await query;
  if (error) {
    console.error("[admin.inbox]", error.message);
    return [];
  }
  return data ?? [];
}

/** Resolve a user id → display email. Admin client because regular reads on
 *  auth.users aren't permitted. Used sparingly — one call per request in the
 *  inbox — so a bulk-lookup helper may become worthwhile later. */
export async function emailFor(userId: string | null): Promise<string | null> {
  if (!userId) return null;
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.getUserById(userId);
    if (error) {
      console.error("[admin.emailFor]", error.message);
      return null;
    }
    return data?.user?.email ?? null;
  } catch (error) {
    console.error("[admin.emailFor]", error);
    return null;
  }
}

/**
 * Batch owner-email resolver for the admin inbox. Replaces an N+1 that built a
 * fresh service-role client AND fired one GoTrue admin call per inbox row:
 * here one admin client is reused and only DISTINCT ids are looked up, so a
 * 20-row inbox owned by 3 clients is 3 calls, not 20 (each previously with its
 * own client). Returns an id -> email Map; ids that error/aren't found are
 * simply absent.
 */
export async function emailsFor(userIds: (string | null)[]): Promise<Map<string, string>> {
  const ids = [...new Set(userIds.filter((id): id is string => Boolean(id)))];
  const map = new Map<string, string>();
  if (ids.length === 0) return map;
  try {
    const admin = createAdminClient();
    await Promise.all(
      ids.map(async (id) => {
        const { data, error } = await admin.auth.admin.getUserById(id);
        if (!error && data?.user?.email) map.set(id, data.user.email);
      }),
    );
  } catch (error) {
    console.error("[admin.emailsFor]", error);
  }
  return map;
}
