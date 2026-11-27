import { createClient, createAdminClient } from "@/lib/supabase/server";
import type { RequestRow } from "@/lib/data/requests";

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
    .in("status", ["submitted", "in_review", "quoted", "confirmed", "in_transit"])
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
    if (error) return null;
    return data?.user?.email ?? null;
  } catch {
    return null;
  }
}
