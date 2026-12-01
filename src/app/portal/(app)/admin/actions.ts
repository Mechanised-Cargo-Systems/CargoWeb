"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createNotifications } from "@/lib/data/notifications";
import { sendEmail, isEmailConfigured } from "@/lib/email";
import { emailFor, currentUserIsAdmin } from "@/lib/data/admin";
import { reportError } from "@/lib/observability";
import { company, baseURL } from "@/content/site";
import { STATUS_LABELS } from "@/lib/data/requests";
import type { RequestStatus } from "@/lib/supabase/types";
import type { ActionResult } from "@/app/portal/actions";

/**
 * Admin mutations. Each action re-verifies `currentUserIsAdmin()` as
 * defence in depth — RLS already gates these at the database layer, but
 * a layered app-side check makes a logic error in RLS a 403 rather than
 * silent success on the wrong row.
 */

const ADMIN_STATUSES: readonly RequestStatus[] = [
  "submitted",
  "in_review",
  "quoted",
  "confirmed",
  "in_transit",
  "completed",
  "archived",
];

const ChangeStatusSchema = z.object({
  requestId: z.string().uuid(),
  status: z.enum(ADMIN_STATUSES as unknown as [RequestStatus, ...RequestStatus[]]),
});

export async function adminChangeStatus(formData: FormData): Promise<ActionResult<null>> {
  if (!(await currentUserIsAdmin())) {
    return { ok: false, error: { message: "Admin access required." } };
  }
  const parsed = ChangeStatusSchema.safeParse({
    requestId: formData.get("requestId"),
    status: formData.get("status"),
  });
  if (!parsed.success) {
    return { ok: false, error: { message: parsed.error.issues[0]?.message ?? "Invalid status." } };
  }

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("requests")
    .select("id, title, status, created_by")
    .eq("id", parsed.data.requestId)
    .maybeSingle();
  if (!before) return { ok: false, error: { message: "Request not found." } };
  if (before.status === parsed.data.status) return { ok: true, data: null };

  const { error } = await supabase
    .from("requests")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.requestId);
  if (error) {
    console.error("[admin.status]", error.message);
    return { ok: false, error: { message: "Couldn't change status." } };
  }

  // Notify the request owner (in-app + email) AFTER the response is sent, via
  // after() — a bare `void` promise is frozen when the serverless function
  // returns, silently dropping the notification/email. Non-fatal (the function
  // try/catches internally).
  after(() => notifyStatusChange(before.id, before.title, before.created_by, parsed.data.status));
  revalidatePath(`/portal/requests/${parsed.data.requestId}`);
  revalidatePath("/portal/admin");
  return { ok: true, data: null };
}

export async function adminClaim(formData: FormData): Promise<ActionResult<null>> {
  if (!(await currentUserIsAdmin())) {
    return { ok: false, error: { message: "Admin access required." } };
  }
  const requestId = String(formData.get("requestId") ?? "").trim();
  if (!requestId) return { ok: false, error: { message: "Missing request id." } };

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ok: false, error: { message: "Not signed in." } };

  const { error } = await supabase
    .from("requests")
    .update({ assigned_to: userData.user.id })
    .eq("id", requestId);
  if (error) {
    console.error("[admin.claim]", error.message);
    return { ok: false, error: { message: "Couldn't claim." } };
  }
  revalidatePath(`/portal/requests/${requestId}`);
  revalidatePath("/portal/admin");
  return { ok: true, data: null };
}

export async function adminUnassign(formData: FormData): Promise<ActionResult<null>> {
  if (!(await currentUserIsAdmin())) {
    return { ok: false, error: { message: "Admin access required." } };
  }
  const requestId = String(formData.get("requestId") ?? "").trim();
  if (!requestId) return { ok: false, error: { message: "Missing request id." } };

  const supabase = await createClient();
  const { error } = await supabase
    .from("requests")
    .update({ assigned_to: null })
    .eq("id", requestId);
  if (error) return { ok: false, error: { message: "Couldn't unassign." } };
  revalidatePath(`/portal/requests/${requestId}`);
  revalidatePath("/portal/admin");
  return { ok: true, data: null };
}

// Internal notification + email dispatcher — used by status changes only.
// Messages already dispatch their own notifications from
// requests/[id]/actions.ts; this stays admin-side so the two paths
// don't race on the same message.
async function notifyStatusChange(requestId: string, title: string, ownerId: string, newStatus: RequestStatus): Promise<void> {
  try {
    const label = STATUS_LABELS[newStatus] ?? newStatus;
    await createNotifications([
      {
        user_id: ownerId,
        kind: "status_change",
        request_id: requestId,
        title: `Status changed on "${title}"`,
        body: `New status: ${label}.`,
      },
    ]);
    if (isEmailConfigured()) {
      // Honour the owner's notification preferences — in-app notification
      // above always fires; only transactional email respects the toggle.
      const { createAdminClient } = await import("@/lib/supabase/server");
      const { withDefaults } = await import("@/lib/prefs");
      const admin = createAdminClient();
      const { data: profile } = await admin.from("profiles").select("dashboard_prefs").eq("id", ownerId).maybeSingle();
      const prefs = withDefaults(profile?.dashboard_prefs ?? null);
      if (prefs.notifications.emailOnStatus) {
        const email = await emailFor(ownerId);
        if (email) {
          await sendEmail({
            to: email,
            subject: `${company.shortName}: "${title}" is now ${label}`,
            text: `Your request "${title}" moved to: ${label}.\n\nOpen it: ${baseURL}/portal/requests/${requestId}\n\n${company.name}`,
          });
        }
      }
    }
  } catch (error) {
    reportError("admin.notifyStatus", error);
  }
}
