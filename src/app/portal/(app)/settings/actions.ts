"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient, createAdminClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { withDefaults, type NotificationPrefs } from "@/lib/prefs";
import type { Json } from "@/lib/supabase/types";
import type { ActionResult } from "@/app/portal/actions";

/**
 * Account + preferences mutations. Every action verifies the caller is
 * authenticated; destructive actions (delete-my-account) require an
 * explicit confirmation token so a UI bug can't delete silently.
 */

const ProfileSchema = z.object({
  displayName: z.string().trim().max(120).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  company: z.string().trim().max(200).optional().nullable(),
});

export async function updateProfile(formData: FormData): Promise<ActionResult<null>> {
  if (!isSupabaseConfigured()) return { ok: false, error: { message: "Portal isn't configured yet." } };
  const parsed = ProfileSchema.safeParse({
    displayName: formData.get("displayName"),
    phone: formData.get("phone"),
    company: formData.get("company"),
  });
  if (!parsed.success) {
    return { ok: false, error: { message: parsed.error.issues[0]?.message ?? "Invalid input." } };
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ok: false, error: { message: "Not signed in." } };

  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: parsed.data.displayName || null,
      phone: parsed.data.phone || null,
      company: parsed.data.company || null,
    })
    .eq("id", userData.user.id);
  if (error) {
    console.error("[settings.updateProfile]", error.message);
    return { ok: false, error: { message: "Couldn't save your profile. Try again." } };
  }
  revalidatePath("/portal/settings");
  return { ok: true, data: null };
}

/**
 * Request an email change. Supabase sends a confirmation link to the NEW
 * address; clicking it finalises the switch. The user stays signed in on
 * the current session throughout.
 *
 * Deliberately rate-limited (per current email + per IP) so a compromised
 * session can't mass-redirect account recovery through an attacker's inbox.
 */
const EmailChangeSchema = z.object({
  newEmail: z.string().trim().toLowerCase().min(5).max(254).email("Enter a valid email address."),
});

export async function changeEmail(formData: FormData): Promise<ActionResult<{ newEmail: string }>> {
  if (!isSupabaseConfigured()) return { ok: false, error: { message: "Portal isn't configured yet." } };
  const parsed = EmailChangeSchema.safeParse({ newEmail: formData.get("newEmail") });
  if (!parsed.success) {
    return { ok: false, error: { message: parsed.error.issues[0]?.message ?? "Invalid email.", field: "newEmail" } };
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ok: false, error: { message: "You're signed out. Please sign in again." } };

  if (parsed.data.newEmail === userData.user.email?.toLowerCase()) {
    return { ok: false, error: { message: "That's already your account email.", field: "newEmail" } };
  }

  // Lazy-import rateLimit to keep this file's hot path tiny (several actions
  // in this module never touch rate limiting).
  const { rateLimit, formatResetDelta } = await import("@/lib/ratelimit");
  const { headers } = await import("next/headers");
  const hdrs = await headers();
  const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || hdrs.get("x-real-ip") || "unknown";
  const [perEmail, perIp] = await Promise.all([
    rateLimit({ bucket: "settings:email-change:email", limit: 3, window: "1 h" }, userData.user.email ?? "unknown"),
    rateLimit({ bucket: "settings:email-change:ip", limit: 5, window: "1 h" }, ip),
  ]);
  const limited = !perEmail.success ? perEmail : !perIp.success ? perIp : null;
  if (limited) {
    return { ok: false, error: { message: `Too many email-change attempts. Try again in ${formatResetDelta(limited.reset)}.` } };
  }

  const { error } = await supabase.auth.updateUser({ email: parsed.data.newEmail });
  if (error) {
    console.error("[settings.changeEmail]", error.message);
    const detail = process.env.NODE_ENV !== "production" ? ` (${error.message})` : "";
    return { ok: false, error: { message: `Couldn't start the email change. Try again.${detail}` } };
  }

  return { ok: true, data: { newEmail: parsed.data.newEmail } };
}

/**
 * Update notification preferences. Reads the existing dashboard_prefs blob,
 * merges the new notification section, writes it back — so we never clobber
 * other (future) preference fields in the same column.
 */
const PrefsSchema = z.object({
  emailOnStatus: z.coerce.boolean(),
  emailOnMessage: z.coerce.boolean(),
});

export async function updateNotificationPrefs(formData: FormData): Promise<ActionResult<null>> {
  if (!isSupabaseConfigured()) return { ok: false, error: { message: "Portal isn't configured yet." } };
  const parsed = PrefsSchema.safeParse({
    emailOnStatus: formData.get("emailOnStatus") === "on" || formData.get("emailOnStatus") === "true",
    emailOnMessage: formData.get("emailOnMessage") === "on" || formData.get("emailOnMessage") === "true",
  });
  if (!parsed.success) return { ok: false, error: { message: "Invalid input." } };

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ok: false, error: { message: "Not signed in." } };

  const { data: current } = await supabase
    .from("profiles")
    .select("dashboard_prefs")
    .eq("id", userData.user.id)
    .maybeSingle();
  const prefs = withDefaults(current?.dashboard_prefs ?? null);
  const nextPrefs: NotificationPrefs = {
    emailOnStatus: parsed.data.emailOnStatus,
    emailOnMessage: parsed.data.emailOnMessage,
  };

  const { error } = await supabase
    .from("profiles")
    .update({ dashboard_prefs: { ...prefs, notifications: nextPrefs } as unknown as Json })
    .eq("id", userData.user.id);
  if (error) {
    console.error("[settings.updateNotificationPrefs]", error.message);
    return { ok: false, error: { message: "Couldn't save preferences. Try again." } };
  }
  revalidatePath("/portal/settings");
  return { ok: true, data: null };
}

/** Accept Terms + Privacy. Called once per account from the acceptance
 *  banner or inline before a first-time request submission. */
export async function acceptTerms(): Promise<ActionResult<null>> {
  if (!isSupabaseConfigured()) return { ok: false, error: { message: "Portal isn't configured yet." } };
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ok: false, error: { message: "Not signed in." } };
  const { error } = await supabase
    .from("profiles")
    .update({ terms_accepted_at: new Date().toISOString() })
    .eq("id", userData.user.id);
  if (error) {
    console.error("[settings.acceptTerms]", error.message);
    return { ok: false, error: { message: "Couldn't record acceptance. Try again." } };
  }
  revalidatePath("/portal", "layout");
  return { ok: true, data: null };
}

/**
 * Tier 2 #24 — sign out of every session, not just this device.
 *
 * `scope: "global"` revokes every refresh token issued to this user, on
 * every device, not just the one calling this action — no admin API or
 * extra privileges needed, Supabase handles it entirely from the user's
 * own session. The right move after "I think my account was accessed from
 * somewhere I didn't expect," which `signOut()`'s single-device default
 * doesn't cover.
 */
export async function signOutEverywhere(): Promise<never> {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "global" });
  } catch (error) {
    console.error("[settings.signOutEverywhere]", error);
  }
  redirect("/portal?error=signed_out_everywhere");
}

/**
 * Serialize everything the user can see about themselves into one JSON
 * payload — their profile, their requests, their messages (even internal
 * ones they authored), their uploaded-document metadata. Client turns the
 * blob into a download. GDPR-style "data portability" minimum.
 */
export async function exportMyData(): Promise<ActionResult<{ filename: string; payload: string }>> {
  if (!isSupabaseConfigured()) return { ok: false, error: { message: "Portal isn't configured yet." } };
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ok: false, error: { message: "Not signed in." } };

  // Each query is RLS-scoped — we only get what this user can see.
  const [profile, requests, messages, documents] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userData.user.id).maybeSingle(),
    supabase.from("requests").select("*"),
    supabase.from("messages").select("*").eq("author_id", userData.user.id),
    supabase.from("documents").select("*").eq("uploaded_by", userData.user.id),
  ]);

  const payload = JSON.stringify(
    {
      exported_at: new Date().toISOString(),
      user: { id: userData.user.id, email: userData.user.email },
      profile: profile.data ?? null,
      requests: requests.data ?? [],
      messages: messages.data ?? [],
      documents_metadata: documents.data ?? [],
    },
    null,
    2,
  );

  const stamp = new Date().toISOString().slice(0, 10);
  return { ok: true, data: { filename: `mcs-portal-export-${stamp}.json`, payload } };
}

const DeleteSchema = z.object({
  confirmation: z.literal("DELETE", { message: "Type DELETE to confirm." }),
});

/**
 * Permanently delete the account.
 *
 * The schema deliberately marks several FKs to `auth.users` as `on delete
 * restrict` (requests.created_by, documents.uploaded_by, messages.author_id,
 * organizations.created_by) so a casual DB-admin "delete user" can't silently
 * orphan live business data. This means `auth.admin.deleteUser` will fail
 * until those dependents are gone. We clear them here, in order, using the
 * service-role admin client:
 *
 *   1. Gather storage paths we'll need to purge (before the cascade drops
 *      the documents rows that name them).
 *   2. Remove storage objects.
 *   3. Delete the user's own requests — cascade clears their
 *      documents/messages/notifications and releases those restrict FKs.
 *   4. Delete any residual messages / documents the user authored on OTHER
 *      users' requests (relevant mostly for admin accounts who leave notes
 *      and uploads on customer requests).
 *   5. Finally delete the auth user — profile cascades, audit_log actor_id
 *      sets null (preserving the trail).
 *
 * Caller is always the account's own owner: we read user id from the
 * session, never from input. Admin client is required because `auth.users`
 * writes are service-role only.
 */
export async function deleteMyAccount(formData: FormData): Promise<ActionResult<null>> {
  if (!isSupabaseConfigured()) return { ok: false, error: { message: "Portal isn't configured yet." } };
  const parsed = DeleteSchema.safeParse({ confirmation: formData.get("confirmation") });
  if (!parsed.success) {
    return { ok: false, error: { message: parsed.error.issues[0]?.message ?? "Confirmation required.", field: "confirmation" } };
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ok: false, error: { message: "Not signed in." } };
  const userId = userData.user.id;

  try {
    const admin = createAdminClient();

    // 1. Collect every storage path tied to this user — files they uploaded
    //    anywhere, plus files anyone uploaded to their own requests.
    const { data: ownedReqs } = await admin
      .from("requests")
      .select("id")
      .eq("created_by", userId);
    const ownedRequestIds: string[] = (ownedReqs ?? []).map((r) => r.id);

    const storagePaths = new Set<string>();
    const { data: ownUploads } = await admin
      .from("documents")
      .select("storage_path")
      .eq("uploaded_by", userId);
    (ownUploads ?? []).forEach((d) => storagePaths.add(d.storage_path));

    if (ownedRequestIds.length) {
      const { data: docsOnOwnReqs } = await admin
        .from("documents")
        .select("storage_path")
        .in("request_id", ownedRequestIds);
      (docsOnOwnReqs ?? []).forEach((d) => storagePaths.add(d.storage_path));
    }

    // 2. Purge storage. Best-effort — a failure here leaves orphans but we
    //    still want the auth record gone (the GDPR outcome the user asked
    //    for), so log and continue rather than throwing.
    if (storagePaths.size) {
      const { error: storageError } = await admin.storage
        .from("request-documents")
        .remove(Array.from(storagePaths));
      if (storageError) {
        console.error("[settings.deleteMyAccount] storage purge:", storageError.message);
      }
    }

    // 3. Delete the user's own requests — cascade removes docs, messages,
    //    notifications on them, and audit_log.actor_id on those rows sets
    //    null via FK.
    if (ownedRequestIds.length) {
      const { error: reqErr } = await admin.from("requests").delete().in("id", ownedRequestIds);
      if (reqErr) throw reqErr;
    }

    // 4. Clear residual rows the user authored elsewhere (admin notes,
    //    admin uploads). These exist on other users' requests and would
    //    otherwise pin auth.users with restrict FKs.
    const { error: msgErr } = await admin.from("messages").delete().eq("author_id", userId);
    if (msgErr) throw msgErr;
    const { error: docErr } = await admin.from("documents").delete().eq("uploaded_by", userId);
    if (docErr) throw docErr;

    // 5. Finally remove the auth user. profiles cascades; audit_log
    //    actor_id drops to null (trail preserved).
    const { error: authErr } = await admin.auth.admin.deleteUser(userId);
    if (authErr) throw authErr;
  } catch (error) {
    console.error("[settings.deleteMyAccount]", error);
    return { ok: false, error: { message: "Couldn't delete your account. Email us and we'll do it manually." } };
  }

  // Burn the session on this device too, then drop the user at the sign-in
  // landing so they see the portal "sign in or sign up" state cleanly.
  await supabase.auth.signOut();
  redirect("/portal?error=account_deleted");
}
