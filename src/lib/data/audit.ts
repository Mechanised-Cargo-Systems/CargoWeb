import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";

/**
 * Typed data access for the user-facing side of `audit_log`. Reads go
 * through the user-scoped client — the `audit_self_read` RLS policy
 * (20261130000003) means this naturally returns only rows where the
 * caller was the actor; no `.eq("actor_id", ...)` filter needed or wanted
 * (adding one would just duplicate what RLS already guarantees).
 */

export type AuditLogRow = Database["public"]["Tables"]["audit_log"]["Row"];

export async function listMyAuditLog(limit = 50): Promise<AuditLogRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("audit_log")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("[data.audit.listMine]", error.message);
    return [];
  }
  return data ?? [];
}
