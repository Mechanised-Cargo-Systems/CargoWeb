import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";

/**
 * Advisories data access. Both reads and writes go through the authenticated
 * client so RLS is the real gate — the `advisories_read_published` policy
 * lets everyone see published rows and the `advisories_*_admin` policies
 * confine draft reads and all writes to admins.
 *
 * The /portal/advisories feed merges rows from here with the legacy MDX
 * files under `src/content/advisories/` so already-committed history stays
 * visible even after we moved to DB-backed posts.
 */

export type AdvisoryRow = Database["public"]["Tables"]["advisories"]["Row"];

/** Only published rows — what the member-facing feed renders. */
export async function listPublishedAdvisories(): Promise<AdvisoryRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("advisories")
    .select("*")
    .eq("published", true)
    .order("published_at", { ascending: false });
  if (error) {
    console.error("[data.advisories.listPublished]", error.message);
    return [];
  }
  return data ?? [];
}

/** Admin-only — pulls drafts too. RLS keeps non-admins out. */
export async function listAllAdvisories(): Promise<AdvisoryRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("advisories")
    .select("*")
    .order("updated_at", { ascending: false });
  if (error) {
    console.error("[data.advisories.listAll]", error.message);
    return [];
  }
  return data ?? [];
}

/** Fetch one by slug — members get null on drafts because of RLS; admins see everything. */
export async function getAdvisoryBySlug(slug: string): Promise<AdvisoryRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("advisories")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) {
    console.error("[data.advisories.getBySlug]", error.message);
    return null;
  }
  return data;
}

/** Fetch one by id — used by the admin edit form. */
export async function getAdvisoryById(id: string): Promise<AdvisoryRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("advisories")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    console.error("[data.advisories.getById]", error.message);
    return null;
  }
  return data;
}

/**
 * Turn a title into a URL-safe slug. Called by the create action when the
 * admin didn't supply one explicitly. Collisions get resolved by appending
 * -2, -3, … (caller's responsibility to loop and retry).
 */
export function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "advisory";
}
