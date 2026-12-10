"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { sanitizeMessageHtml, sanitizeAdvisoryHtml } from "@/lib/sanitize";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/guards";
import { rateLimit, formatResetDelta } from "@/lib/ratelimit";
import { createNotifications, listAdminUserIds, getOwnerNotifyContext } from "@/lib/data/notifications";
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
  const requestId = String(formData.get("requestId") ?? "").trim();
  const file = formData.get("file");
  if (!requestId) return { ok: false, error: { message: "Missing request id." } };
  if (!(file instanceof File)) return { ok: false, error: { message: "No file selected." } };

  if (file.size === 0) return { ok: false, error: { message: "That file is empty." } };
  if (file.size > MAX_BYTES) return { ok: false, error: { message: "Files must be 25 MB or smaller." } };
  if (!ALLOWED_MIMES.has(file.type)) {
    return { ok: false, error: { message: `We don't accept ${file.type || "that file type"} — PDF, image, Word, Excel, CSV, or text only.` } };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth.data;

  // Rate-limit per user to prevent an accidental drop-100-files-at-once from
  // DDoSing our Supabase quota. 20/min is generous for real usage.
  const limit = await rateLimit({ bucket: "upload:user", limit: 20, window: "1 m" }, user.id);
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
      uploaded_by: user.id,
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

const DeleteDocumentSchema = z.object({
  id: z.string().uuid(),
  requestId: z.string().uuid(),
});

export async function deleteDocument(formData: FormData): Promise<ActionResult<null>> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase } = auth.data;

  const ids = DeleteDocumentSchema.safeParse({
    id: String(formData.get("id") ?? "").trim(),
    requestId: String(formData.get("requestId") ?? "").trim(),
  });
  if (!ids.success) return { ok: false, error: { message: "Missing id." } };
  const { id, requestId } = ids.data;

  // DELETE … RETURNING storage_path: one round-trip, and the returned rows
  // tell us whether anything was actually deleted. RLS filtering a delete to
  // zero rows is NOT an error in Supabase — the old code reported success
  // when a member tried to delete someone else's upload. Storage is only
  // touched after the row is confirmed gone.
  const { data: deleted, error } = await supabase
    .from("documents")
    .delete()
    .eq("id", id)
    .select("storage_path");
  if (error || !deleted?.length) {
    if (error) console.error("[docs.delete] metadata:", error.message);
    return { ok: false, error: { message: "Couldn't delete — you can only delete files you uploaded." } };
  }
  const { data: removed, error: storageError } = await supabase.storage
    .from("request-documents")
    .remove(deleted.map((d) => d.storage_path));
  // Storage also reports an RLS-filtered remove as success with an empty
  // list, so compare counts. The row is already gone (the user-visible
  // outcome); an orphaned object is an ops clean-up item, not a user error —
  // but it must be visible.
  if (storageError || (removed?.length ?? 0) < deleted.length) {
    reportError("docs.delete.storage", storageError ?? new Error("storage object not removed"), { documentId: id });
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
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth.data;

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

  const limit = await rateLimit({ bucket: "message:user", limit: 30, window: "1 m" }, user.id);
  if (!limit.success) {
    return { ok: false, error: { message: `Slow down a touch — try again in ${formatResetDelta(limit.reset)}.` } };
  }

  // Body arrives as HTML from the TipTap composer — sanitize through a strict
  // allowlist. The allowlist IS the security boundary; any tag not listed there
  // cannot reach the DB. (See src/lib/sanitize.ts for why this is sanitize-html
  // and not DOMPurify/jsdom.)
  const htmlBody = sanitizeMessageHtml(parsed.data.body);
  // Plain text passes through unchanged, so a composer that sends raw text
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
      author_id: user.id,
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

  // The parent request's updated_at is bumped by the messages_bump_request
  // trigger (migration 20261210000001), so the inbox re-sorts for every
  // poster — the owner's own client can't update a request past 'submitted'.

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
    after(() => fanOutMessageNotification(parsed.data.requestId, user.id));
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
    // Honour the owner's opt-out before spending the Mailtrap quota + attention.
    const ctx = await getOwnerNotifyContext(ownerUserId, "emailOnMessage");
    if (!ctx) return;
    await sendEmail({
      to: ctx.email,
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
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase } = auth.data;

  const parsed = BriefSchema.safeParse({
    requestId: formData.get("requestId"),
    brief: formData.get("brief"),
  });
  if (!parsed.success) {
    return { ok: false, error: { message: parsed.error.issues[0]?.message ?? "Invalid input." } };
  }
  // TipTap output is HTML — run it through the same allowlist as every other
  // stored rich text (src/lib/sanitize.ts is the single trust boundary). The
  // brief toolbar offers headings, so the advisory allowlist fits.
  const brief = sanitizeAdvisoryHtml(parsed.data.brief).trim();

  // `.select()` so an RLS-filtered zero-row update (not the user's request)
  // is reported instead of silently "saved".
  const { data, error } = await supabase
    .from("requests")
    .update({ cargo_summary: brief || null })
    .eq("id", parsed.data.requestId)
    .select("id");
  if (error || !data?.length) {
    if (error) console.error("[brief.update]", error.message);
    return { ok: false, error: { message: "Couldn't save the brief. Refresh and try again." } };
  }
  revalidatePath(`/portal/requests/${parsed.data.requestId}`);
  return { ok: true, data: null };
}

