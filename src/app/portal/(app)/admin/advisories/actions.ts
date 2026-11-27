"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import DOMPurify from "isomorphic-dompurify";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { currentUserIsAdmin } from "@/lib/data/admin";
import { slugify } from "@/lib/data/advisories";
import type { Database } from "@/lib/supabase/types";
import type { ActionResult } from "@/app/portal/actions";

type AdvisoryUpdate = Database["public"]["Tables"]["advisories"]["Update"];

/**
 * Advisory mutations. Every action re-verifies `currentUserIsAdmin()` at the
 * app layer on top of the RLS admin-only policies — a bug in one gate becomes
 * a 403 instead of silent success on the wrong row.
 *
 * `body_html` comes from the admin's TipTap editor and MUST be sanitized here
 * before storage. The reader page renders the stored HTML directly with
 * dangerouslySetInnerHTML, so this file is the trust boundary.
 */

const ALLOWED_TAGS = [
  "p", "br", "strong", "em", "u", "ul", "ol", "li",
  "a", "code", "pre", "blockquote",
  "h1", "h2", "h3", "h4",
  "hr",
];
const ALLOWED_ATTR = ["href", "target", "rel"];

function sanitize(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
  });
}

const AdvisorySchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(200),
  summary: z.string().trim().min(1, "Summary is required.").max(500),
  body_html: z.string().trim().min(1, "The body can't be empty.").max(50_000),
  tag: z.string().trim().max(60).optional().nullable(),
  slug: z.string().trim().max(80).optional().nullable(),
});

export async function createAdvisory(formData: FormData): Promise<ActionResult<{ id: string; slug: string }>> {
  if (!isSupabaseConfigured()) return { ok: false, error: { message: "Portal isn't configured yet." } };
  if (!(await currentUserIsAdmin())) return { ok: false, error: { message: "Admin access required." } };

  const parsed = AdvisorySchema.safeParse({
    title: formData.get("title"),
    summary: formData.get("summary"),
    body_html: formData.get("body_html"),
    tag: formData.get("tag") || null,
    slug: formData.get("slug") || null,
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: { message: issue?.message ?? "Invalid input.", field: String(issue?.path?.[0] ?? "") } };
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ok: false, error: { message: "Not signed in." } };

  const sanitisedBody = sanitize(parsed.data.body_html);
  if (!sanitisedBody.trim()) {
    return { ok: false, error: { message: "The body became empty after sanitisation — add some real content.", field: "body_html" } };
  }

  // Resolve a unique slug — start from either the explicit one or a slugified
  // title, then append -2, -3, … on conflict until one sticks (bounded loop).
  const baseSlug = slugify(parsed.data.slug?.trim() || parsed.data.title);
  let slug = baseSlug;
  for (let suffix = 2; suffix <= 50; suffix++) {
    const { data: existing } = await supabase.from("advisories").select("id").eq("slug", slug).maybeSingle();
    if (!existing) break;
    slug = `${baseSlug}-${suffix}`;
  }

  const { data, error } = await supabase
    .from("advisories")
    .insert({
      slug,
      title: parsed.data.title,
      summary: parsed.data.summary,
      body_html: sanitisedBody,
      tag: parsed.data.tag || null,
      author_id: userData.user.id,
      published: false,
    })
    .select("id, slug")
    .single();
  if (error || !data) {
    console.error("[advisories.create]", error?.message);
    return { ok: false, error: { message: "Couldn't create the advisory. Try again." } };
  }

  revalidatePath("/portal/admin/advisories");
  revalidatePath("/portal/advisories");
  return { ok: true, data: { id: data.id, slug: data.slug } };
}

export async function updateAdvisory(formData: FormData): Promise<ActionResult<null>> {
  if (!isSupabaseConfigured()) return { ok: false, error: { message: "Portal isn't configured yet." } };
  if (!(await currentUserIsAdmin())) return { ok: false, error: { message: "Admin access required." } };

  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { ok: false, error: { message: "Missing advisory id." } };

  const parsed = AdvisorySchema.safeParse({
    title: formData.get("title"),
    summary: formData.get("summary"),
    body_html: formData.get("body_html"),
    tag: formData.get("tag") || null,
    slug: formData.get("slug") || null,
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: { message: issue?.message ?? "Invalid input.", field: String(issue?.path?.[0] ?? "") } };
  }

  const sanitisedBody = sanitize(parsed.data.body_html);
  if (!sanitisedBody.trim()) {
    return { ok: false, error: { message: "The body became empty after sanitisation — add some real content.", field: "body_html" } };
  }

  const supabase = await createClient();
  const updates: AdvisoryUpdate = {
    title: parsed.data.title,
    summary: parsed.data.summary,
    body_html: sanitisedBody,
    tag: parsed.data.tag || null,
  };
  // Allow renaming the slug but only to a free value — otherwise keep what's there.
  if (parsed.data.slug) {
    const nextSlug = slugify(parsed.data.slug);
    const { data: existing } = await supabase
      .from("advisories")
      .select("id")
      .eq("slug", nextSlug)
      .neq("id", id)
      .maybeSingle();
    if (existing) {
      return { ok: false, error: { message: "Another advisory already uses that slug.", field: "slug" } };
    }
    updates.slug = nextSlug;
  }

  const { error } = await supabase.from("advisories").update(updates).eq("id", id);
  if (error) {
    console.error("[advisories.update]", error.message);
    return { ok: false, error: { message: "Couldn't save your changes. Try again." } };
  }

  revalidatePath("/portal/admin/advisories");
  revalidatePath("/portal/advisories");
  // Slug may have changed — revalidate both old and new detail paths via the
  // parent layout refresh above. Also revalidate the old slug's detail path
  // if present so a crawler cache clears.
  return { ok: true, data: null };
}

export async function publishAdvisory(formData: FormData): Promise<ActionResult<null>> {
  if (!isSupabaseConfigured()) return { ok: false, error: { message: "Portal isn't configured yet." } };
  if (!(await currentUserIsAdmin())) return { ok: false, error: { message: "Admin access required." } };
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { ok: false, error: { message: "Missing advisory id." } };

  const supabase = await createClient();
  // Only stamp published_at the first time; later toggles keep the original date
  // so the feed doesn't re-sort when an admin re-publishes after an edit.
  const { data: current } = await supabase.from("advisories").select("published_at").eq("id", id).maybeSingle();
  const stamp = current?.published_at ?? new Date().toISOString();
  const { error } = await supabase
    .from("advisories")
    .update({ published: true, published_at: stamp })
    .eq("id", id);
  if (error) {
    console.error("[advisories.publish]", error.message);
    return { ok: false, error: { message: "Couldn't publish. Try again." } };
  }
  revalidatePath("/portal/admin/advisories");
  revalidatePath("/portal/advisories");
  return { ok: true, data: null };
}

export async function unpublishAdvisory(formData: FormData): Promise<ActionResult<null>> {
  if (!isSupabaseConfigured()) return { ok: false, error: { message: "Portal isn't configured yet." } };
  if (!(await currentUserIsAdmin())) return { ok: false, error: { message: "Admin access required." } };
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { ok: false, error: { message: "Missing advisory id." } };

  const supabase = await createClient();
  const { error } = await supabase.from("advisories").update({ published: false }).eq("id", id);
  if (error) {
    console.error("[advisories.unpublish]", error.message);
    return { ok: false, error: { message: "Couldn't unpublish. Try again." } };
  }
  revalidatePath("/portal/admin/advisories");
  revalidatePath("/portal/advisories");
  return { ok: true, data: null };
}

const DeleteSchema = z.object({
  id: z.string().uuid(),
  confirmation: z.literal("DELETE", { message: "Type DELETE to confirm." }),
});

export async function deleteAdvisory(formData: FormData): Promise<ActionResult<null>> {
  if (!isSupabaseConfigured()) return { ok: false, error: { message: "Portal isn't configured yet." } };
  if (!(await currentUserIsAdmin())) return { ok: false, error: { message: "Admin access required." } };
  const parsed = DeleteSchema.safeParse({ id: formData.get("id"), confirmation: formData.get("confirmation") });
  if (!parsed.success) {
    return { ok: false, error: { message: parsed.error.issues[0]?.message ?? "Confirmation required." } };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("advisories").delete().eq("id", parsed.data.id);
  if (error) {
    console.error("[advisories.delete]", error.message);
    return { ok: false, error: { message: "Couldn't delete. Try again." } };
  }
  revalidatePath("/portal/admin/advisories");
  revalidatePath("/portal/advisories");
  redirect("/portal/admin/advisories");
}
