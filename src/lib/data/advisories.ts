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

/**
 * A "table not in schema cache" or "relation does not exist" error means the
 * advisories migration hasn't been applied yet (expected before first deploy
 * and whenever a dev clones fresh). We want the page to degrade cleanly —
 * MDX posts still render on the public feed, the admin page still loads —
 * rather than log on every request. This matcher lets us silently swallow
 * exactly that class of error; real schema problems still surface.
 */
function isTableMissing(message: string): boolean {
  return /schema cache|relation .* does not exist/i.test(message);
}

/** Warn once per process so the dev notices to run the migration, but
 *  subsequent renders don't repeat the log. */
const warnedOnce = new Set<string>();
function warnMissingTable(scope: string): void {
  if (warnedOnce.has(scope)) return;
  warnedOnce.add(scope);
  console.warn(
    `[${scope}] advisories table missing — apply supabase/migrations/20261126000001_advisories.sql in the SQL Editor to enable DB-backed advisories. MDX posts still render.`,
  );
}

/** Only published rows — what the member-facing feed renders. */
export async function listPublishedAdvisories(): Promise<AdvisoryRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("advisories")
    .select("*")
    .eq("published", true)
    .order("published_at", { ascending: false });
  if (error) {
    if (isTableMissing(error.message)) {
      warnMissingTable("data.advisories.listPublished");
    } else {
      console.error("[data.advisories.listPublished]", error.message);
    }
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
    if (isTableMissing(error.message)) {
      warnMissingTable("data.advisories.listAll");
    } else {
      console.error("[data.advisories.listAll]", error.message);
    }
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
    if (isTableMissing(error.message)) {
      warnMissingTable("data.advisories.getBySlug");
    } else {
      console.error("[data.advisories.getBySlug]", error.message);
    }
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
    if (isTableMissing(error.message)) {
      warnMissingTable("data.advisories.getById");
    } else {
      console.error("[data.advisories.getById]", error.message);
    }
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
