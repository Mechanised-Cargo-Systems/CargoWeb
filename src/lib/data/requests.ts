import { createClient } from "@/lib/supabase/server";
import type { Database, RequestStatus } from "@/lib/supabase/types";

/**
 * Typed data access for the `requests` table. All reads go through the user's
 * authenticated Supabase client so RLS enforces who sees what — the queries
 * here are just "SELECT *"-style; the WHERE clause lives in the policy.
 *
 * Pure constants (STATUS_LABELS, BUCKET_LABELS, etc.) live in
 * `requests.constants.ts` so client components can import them without
 * dragging server-only `next/headers` into the browser bundle.
 */

export type RequestRow = Database["public"]["Tables"]["requests"]["Row"];

export { STATUS_LABELS, BUCKET_LABELS, ADMIN_STATUSES } from "./requests.constants";
export type { RequestBucket } from "./requests.constants";

import type { RequestBucket } from "./requests.constants";

export const ACTIVE_STATUSES: RequestStatus[] = ["submitted", "in_review", "quoted", "confirmed", "in_transit"];

function bucketStatuses(bucket: RequestBucket): RequestStatus[] | null {
  switch (bucket) {
    case "active":
      return ACTIVE_STATUSES;
    case "draft":
      return ["draft"];
    case "completed":
      return ["completed"];
    case "archived":
      return ["archived"];
    case "all":
    default:
      return null;
  }
}

export async function listRequests(bucket: RequestBucket = "active"): Promise<RequestRow[]> {
  const supabase = await createClient();
  let query = supabase.from("requests").select("*").order("updated_at", { ascending: false });
  const statuses = bucketStatuses(bucket);
  if (statuses) query = query.in("status", statuses);
  const { data, error } = await query;
  if (error) {
    // RLS "no rows" doesn't error — anything we catch here is a real
    // problem (schema mismatch, Postgres down). Surfaced as empty-list so
    // the UI renders its "something went wrong" empty state cleanly.
    console.error("[data.requests.list]", error.message);
    return [];
  }
  return data ?? [];
}

export async function getRequest(id: string): Promise<RequestRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("requests").select("*").eq("id", id).maybeSingle();
  if (error) {
    console.error("[data.requests.get]", error.message);
    return null;
  }
  return data;
}

/**
 * Distinct origins + destinations the CURRENT USER has used before, newest
 * usage first. Fed into the New Request form's autocomplete so returning
 * clients don't retype "Dar es Salaam" every submission.
 *
 * Explicitly scoped to `created_by = me` on top of RLS — admin accounts can
 * see every user's requests, but their own New Request autocomplete should
 * never surface other customers' routes (minor privacy / confusion fix).
 */
export async function savedLocations(limit = 20): Promise<{ origins: string[]; destinations: string[] }> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { origins: [], destinations: [] };
  const { data, error } = await supabase
    .from("requests")
    .select("origin, destination, updated_at")
    .eq("created_by", userData.user.id)
    .order("updated_at", { ascending: false })
    .limit(200);
  if (error || !data) return { origins: [], destinations: [] };
  const origins: string[] = [];
  const destinations: string[] = [];
  const seenO = new Set<string>();
  const seenD = new Set<string>();
  for (const row of data) {
    if (row.origin && !seenO.has(row.origin)) {
      seenO.add(row.origin);
      origins.push(row.origin);
    }
    if (row.destination && !seenD.has(row.destination)) {
      seenD.add(row.destination);
      destinations.push(row.destination);
    }
    if (origins.length >= limit && destinations.length >= limit) break;
  }
  return { origins: origins.slice(0, limit), destinations: destinations.slice(0, limit) };
}

/**
 * The N most recently updated requests for the current user — fed into the
 * dashboard's "Your Activity" widget. RLS scopes to the viewer; no extra
 * WHERE needed.
 */
export async function listRecentRequests(limit = 5): Promise<RequestRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requests")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("[data.requests.recent]", error.message);
    return [];
  }
  return data ?? [];
}

/** How many of the current user's requests are in an active (in-flight) state.
 *  Powers the "Your Pending" chip in the dashboard strip. */
export async function pendingCount(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("requests")
    .select("*", { count: "exact", head: true })
    .in("status", ACTIVE_STATUSES);
  if (error) return 0;
  return count ?? 0;
}

/**
 * Summary counts per bucket for the filter chips.
 *
 * Uses one head+count query per bucket (five parallel round-trips) rather than
 * fetching every row to tally in JS. The old approach pulled the full row set —
 * fine for a single user, but an admin's RLS scope is EVERY request, so it
 * would have transferred the entire table (and silently under-counted past any
 * row cap) on each render. Count queries transfer no rows.
 */
export async function countsByBucket(): Promise<Record<RequestBucket, number>> {
  const supabase = await createClient();
  const countFor = async (statuses: RequestStatus[] | null): Promise<number> => {
    let query = supabase.from("requests").select("*", { count: "exact", head: true });
    if (statuses) query = query.in("status", statuses);
    const { count, error } = await query;
    if (error) {
      console.error("[data.requests.counts]", error.message);
      return 0;
    }
    return count ?? 0;
  };
  const [active, draft, completed, archived, all] = await Promise.all([
    countFor(ACTIVE_STATUSES),
    countFor(["draft"]),
    countFor(["completed"]),
    countFor(["archived"]),
    countFor(null),
  ]);
  return { active, draft, completed, archived, all };
}
