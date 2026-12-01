"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import DOMPurify from "isomorphic-dompurify";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { rateLimit, formatResetDelta } from "@/lib/ratelimit";
import { createNotifications, listAdminUserIds } from "@/lib/data/notifications";
import { sendEmail, isEmailConfigured } from "@/lib/email";
import { scanFile } from "@/lib/virusscan";
import { reportError } from "@/lib/observability";
import { company, baseURL } from "@/content/site";
import type { ActionResult } from "@/app/portal/actions";

/**
 * Per-request mutations: upload a document, post a message, update the brief.
 * Every action runs through the user's Supabase client so RLS is the real
 * gatekeeper — we don't re-check "is this your request?" in app code because
 * `is_request_member()` on the DB side already does it, and doubling up
 * creates drift.
 */

// ── Upload a document ────────────────────────────────────────────────────────

/** Cheap client-side whitelist so a malicious filename can't trick the viewer. */
const ALLOWED_MIMES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "text/csv",
  "text/plain",
]);

const MAX_BYTES = 25 * 1024 * 1024; // matches the schema CHECK constraint

export async function uploadDocument(formData: FormData): Promise<ActionResult<{ id: string }>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: { message: "Portal isn't configured yet." } };
  }

  const requestId = String(formData.get("requestId") ?? "").trim();
  const file = formData.get("file");
  if (!requestId) return { ok: false, error: { message: "Missing request id." } };
  if (!(file instanceof File)) return { ok: false, error: { message: "No file selected." } };

  if (file.size === 0) return { ok: false, error: { message: "That file is empty." } };
  if (file.size > MAX_BYTES) return { ok: false, error: { message: "Files must be 25 MB or smaller." } };
  if (!ALLOWED_MIMES.has(file.type)) {
    return { ok: false, error: { message: `We don't accept ${file.type || "that file type"} — PDF, image, Word, Excel, CSV, or text only.` } };
  }

  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return { ok: false, error: { message: "You're signed out. Please sign in again." } };

  // Rate-limit per user to prevent an accidental drop-100-files-at-once from
  // DDoSing our Supabase quota. 20/min is generous for real usage.
  const limit = await rateLimit({ bucket: "upload:user", limit: 20, window: "1 m" }, userData.user.id);
  if (!limit.success) {
    return { ok: false, error: { message: `Too many uploads at once. Try again in ${formatResetDelta(limit.reset)}.` } };
  }

  // Scan BEFORE anything touches storage — see src/lib/virusscan.ts for why
  // this runs ahead of the upload rather than async afterward. `clean` is
  // `null` when the scan didn't run at all (no API key, provider error);
  // only an explicit `false` blocks the upload.
  const scan = await scanFile(file);
  if (scan.clean === false) {
    console.warn("[docs.upload] rejected — threat detected:", scan.threatName);
    return { ok: false, error: { message: "This file was flagged by malware scanning and can't be uploaded." } };
  }

  // Storage path convention matches the RLS policy from the schema:
  //   requests/<request_id>/<timestamp>-<safeFilename>
  // `storage.foldername(name)[2]` in the policy reads the request_id back out.
  const safeName = file.name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-100) || "file";
  const stamp = String(formData.get("stamp") ?? Math.floor(performance.now())).slice(0, 20);
  const storagePath = `requests/${requestId}/${stamp}-${safeName}`;

  // Wrap storage call in try/catch — the Storage REST client can throw a
  // raw "Failed to fetch" if the bucket doesn't exist or the project is
  // unreachable; surface that as a typed error the UI can translate.
  let uploadError: { message: string } | null = null;
  try {
    const res = await supabase.storage
      .from("request-documents")
      .upload(storagePath, file, { contentType: file.type, upsert: false });
    uploadError = res.error;
  } catch (thrown) {
    const message = thrown instanceof Error ? thrown.message : String(thrown);
    uploadError = { message: `Storage unreachable: ${message}` };
  }
  if (uploadError) {
    console.error("[docs.upload] storage error:", uploadError.message);
    const devHint =
      process.env.NODE_ENV !== "production"
        ? ` (${uploadError.message})`
        : "";
    const hint = /not found|does not exist|bucket/i.test(uploadError.message)
      ? " — the 'request-documents' storage bucket may not exist in Supabase yet."
      : "";
    return {
      ok: false,
      error: { message: `Couldn't upload. Try again, or email us the file directly.${hint}${devHint}` },
    };
  }

  const { data, error } = await supabase
    .from("documents")
    .insert({
      request_id: requestId,
      filename: file.name,
      mime_type: file.type,
      size_bytes: file.size,
      storage_path: storagePath,
      uploaded_by: userData.user.id,
    })
    .select("id")
    .single();
  if (error || !data) {
    // Roll back the storage upload so we don't end up with an orphan object.
    await supabase.storage.from("request-documents").remove([storagePath]);
    console.error("[docs.upload] metadata insert:", error?.message);
    return { ok: false, error: { message: "Couldn't save the file metadata. Try again." } };
  }

  revalidatePath(`/portal/requests/${requestId}`);
  return { ok: true, data: { id: data.id } };
}

export async function deleteDocument(formData: FormData): Promise<ActionResult<null>> {
  const id = String(formData.get("id") ?? "").trim();
  const requestId = String(formData.get("requestId") ?? "").trim();
  if (!id || !requestId) return { ok: false, error: { message: "Missing id." } };

  const supabase = await createClient();
  // Fetch the storage path first so we can delete the object AFTER the row;
  // if the row delete fails (RLS, wrong user), we leave storage untouched.
  const { data: doc } = await supabase.from("documents").select("storage_path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("documents").delete().eq("id", id);
  if (error) {
    console.error("[docs.delete] metadata:", error.message);
    return { ok: false, error: { message: "Couldn't delete — you can only delete your own uploads." } };
  }
  if (doc?.storage_path) {
    await supabase.storage.from("request-documents").remove([doc.storage_path]);
  }
  revalidatePath(`/portal/requests/${requestId}`);
  return { ok: true, data: null };
}

// ── Messages ─────────────────────────────────────────────────────────────────

const MessageSchema = z.object({
  requestId: z.string().uuid(),
  body: z.string().trim().min(1, "Write something.").max(20_000),
  // Admin-only toggle — when true, the message is marked `is_internal`
  // and RLS hides it from the request's owner entirely. Clients attempting
  // to pass true are rejected by the message-insert RLS policy.
  isInternal: z.coerce.boolean().optional(),
  // Optional parent for threaded replies — one level of nesting (the UI
  // flattens grand-children to top level so the thread stays readable).
  parentId: z.string().uuid().optional(),
});

export async function postMessage(formData: FormData): Promise<ActionResult<{ id: string }>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: { message: "Portal isn't configured yet." } };
  }
  const parsed = MessageSchema.safeParse({
    requestId: formData.get("requestId"),
    body: formData.get("body"),
    isInternal: formData.get("isInternal") || undefined,
    parentId: formData.get("parentId") || undefined,
  });
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return { ok: false, error: { message: first?.message ?? "Invalid input.", field: String(first?.path?.[0] ?? "") } };
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ok: false, error: { message: "You're signed out. Please sign in again." } };

  const limit = await rateLimit({ bucket: "message:user", limit: 30, window: "1 m" }, userData.user.id);
  if (!limit.success) {
    return { ok: false, error: { message: `Slow down a touch — try again in ${formatResetDelta(limit.reset)}.` } };
  }

  // Body arrives as HTML from the TipTap composer — sanitize through
  // DOMPurify with a strict allowlist. The allowlist IS the security
  // boundary; any tag not listed here cannot reach the DB.
  const htmlBody = DOMPurify.sanitize(parsed.data.body, {
    ALLOWED_TAGS: ["p", "br", "strong", "em", "u", "ul", "ol", "li", "a", "code", "blockquote"],
    ALLOWED_ATTR: ["href", "target", "rel"],
    ALLOW_DATA_ATTR: false,
  });
  // DOMPurify leaves plain text as-is, so a composer that sends raw text
  // (e.g. a scripted client, or a future fallback) still produces a safe
  // string — the empty result from an all-stripped message is caught below.
  if (!htmlBody.trim()) {
    return { ok: false, error: { message: "Write something with real content.", field: "body" } };
  }

  // Flatten grand-children — if the admin replies to a reply, the parent
  // becomes the TOP-level message in that sub-thread. One level of nesting
  // keeps the UI readable; deeper trees quickly become unreadable without
  // dedicated chat UX we don't want to build yet.
  //
  // Also inherit the parent's `is_internal` flag: a public reply to an
  // internal note would otherwise be visible to a non-admin owner whose RLS
  // policy hid the parent — the UI would then orphan the reply under a
  // missing parent (silent message loss). Forcing the reply internal keeps
  // the two rows consistent for every viewer.
  let parentId = parsed.data.parentId ?? null;
  let forceInternal = false;
  if (parentId) {
    const { data: parent } = await supabase
      .from("messages")
      .select("id, parent_id, request_id, is_internal")
      .eq("id", parentId)
      .maybeSingle();
    if (!parent || parent.request_id !== parsed.data.requestId) {
      return { ok: false, error: { message: "Reply target not found on this request." } };
    }
    if (parent.parent_id) parentId = parent.parent_id;
    if (parent.is_internal) forceInternal = true;
  }

  const isInternal = forceInternal || parsed.data.isInternal === true;

  const { data, error } = await supabase
    .from("messages")
    .insert({
      request_id: parsed.data.requestId,
      author_id: userData.user.id,
      body_html: htmlBody,
      is_internal: isInternal,
      parent_id: parentId,
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("[messages.post]", error?.message);
    return { ok: false, error: { message: "Couldn't post that message. Try again." } };
  }

  // Bump the parent request's updated_at so the list re-sorts.
  await supabase.from("requests").update({ updated_at: new Date().toISOString() }).eq("id", parsed.data.requestId);

  // Fan out notifications — never for internal notes (admin-only visibility).
  // All notification plumbing is best-effort: a failed send never turns into
  // a failed message. The primary message is already in the DB. Uses the
  // resolved `isInternal` (after inheritance from the parent), not the raw
  // flag — otherwise a reply inheriting internal from its parent would still
  // ping the owner about a message they can't see.
  if (!isInternal) {
    // after() keeps the fan-out alive past the response on serverless; a bare
    // `void` promise would be frozen when the function returns, dropping the
    // admin notifications + email. Best-effort (the helper try/catches).
    after(() => fanOutMessageNotification(parsed.data.requestId, userData.user.id));
  }

  revalidatePath(`/portal/requests/${parsed.data.requestId}`);
  return { ok: true, data: { id: data.id } };
}

/**
 * Best-effort notification fan-out for a new message. Reads the request to
 * learn who the author ISN'T (client vs admin), notifies the other side via
 * in-app notification rows AND transactional email. Runs detached from the
 * caller's promise; swallows any failure so the user-facing action never
 * blocks on email deliverability.
 */
async function fanOutMessageNotification(requestId: string, authorId: string): Promise<void> {
  try {
    const supabase = await createClient();
    const { data: request } = await supabase
      .from("requests")
      .select("id, title, created_by")
      .eq("id", requestId)
      .maybeSingle();
    if (!request) return;

    const authorIsOwner = authorId === request.created_by;
    const recipients: string[] = authorIsOwner
      ? await listAdminUserIds() // client posted → notify every admin
      : [request.created_by]; // admin posted → notify the one owner

    const deduped = recipients.filter((id) => id !== authorId);
    if (deduped.length === 0) return;

    await createNotifications(
      deduped.map((userId) => ({
        user_id: userId,
        kind: "message" as const,
        request_id: requestId,
        title: `New message on "${request.title}"`,
        body: authorIsOwner
          ? "A client posted a message on their request."
          : "The MCS team replied on your request.",
      })),
    );

    // Email the request owner only when an admin replied AND the owner has
    // opted in to message emails. Admins see the thread in their inbox view;
    // no separate email digest.
    if (!authorIsOwner && isEmailConfigured()) {
      await notifyOwnerByEmail(request.created_by, request.title, request.id);
    }
  } catch (error) {
    reportError("messages.fanOut", error);
  }
}

async function notifyOwnerByEmail(ownerUserId: string, requestTitle: string, requestId: string): Promise<void> {
  try {
    // Check the owner's notification preferences — honour an opt-out before
    // spending the Mailtrap quota and the user's attention.
    const { createAdminClient } = await import("@/lib/supabase/server");
    const { withDefaults } = await import("@/lib/prefs");
    const admin = createAdminClient();
    const { data: profile } = await admin.from("profiles").select("dashboard_prefs").eq("id", ownerUserId).maybeSingle();
    const prefs = withDefaults(profile?.dashboard_prefs ?? null);
    if (!prefs.notifications.emailOnMessage) return;

    // Fetch the owner's email via the admin client — regular SELECT on
    // auth.users isn't permitted, so we go through the service role.
    const { data } = await admin.auth.admin.getUserById(ownerUserId);
    const email = data?.user?.email;
    if (!email) return;
    await sendEmail({
      to: email,
      subject: `${company.shortName}: new reply on "${requestTitle}"`,
      text: `The MCS ops team replied on your request "${requestTitle}".\n\nOpen the thread: ${baseURL}/portal/requests/${requestId}\n\nYou can reply directly in the portal; both sides see every message.\n\n${company.name}`,
    });
  } catch (error) {
    reportError("messages.notifyEmail", error);
  }
}

// ── Brief (cargo_summary) ─────────────────────────────────────────────────────

const BriefSchema = z.object({
  requestId: z.string().uuid(),
  brief: z.string().trim().max(5000),
});

export async function updateBrief(formData: FormData): Promise<ActionResult<null>> {
  const parsed = BriefSchema.safeParse({
    requestId: formData.get("requestId"),
    brief: formData.get("brief"),
  });
  if (!parsed.success) {
    return { ok: false, error: { message: parsed.error.issues[0]?.message ?? "Invalid input." } };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("requests")
    .update({ cargo_summary: parsed.data.brief || null })
    .eq("id", parsed.data.requestId);
  if (error) {
    console.error("[brief.update]", error.message);
    return { ok: false, error: { message: "Couldn't save the brief. Try again." } };
  }
  revalidatePath(`/portal/requests/${parsed.data.requestId}`);
  return { ok: true, data: null };
}

