import { createClient, createAdminClient } from "@/lib/supabase/server";
import { reportError } from "@/lib/observability";
import { withDefaults, type NotificationPrefs } from "@/lib/prefs";
import type { Database } from "@/lib/supabase/types";

/**
 * Typed data access for notifications. Reads go through the user-scoped
 * client so RLS enforces "only your own notifications" for free; writes
 * to the table go through the service-role client (createAdminClient)
 * because the RLS has no insert policy — notifications are system-generated,
 * never user-written.
 */

export type NotificationRow = Database["public"]["Tables"]["notifications"]["Row"];

export async function listNotifications(limit = 20): Promise<NotificationRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("[data.notifications.list]", error.message);
    return [];
  }
  return data ?? [];
}

/** Service-role admins list — used to fan out notifications to every admin
 *  whenever a client posts. Uses the admin client because the profiles RLS
 *  only lets users read their own row; a system fan-out needs the full list.
 */
export async function listAdminUserIds(): Promise<string[]> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.from("profiles").select("id").eq("role", "admin");
    if (error) {
      console.error("[data.notifications.adminIds]", error.message);
      return [];
    }
    return (data ?? []).map((row) => row.id);
  } catch (error) {
    console.error("[data.notifications.adminIds] admin client unavailable:", error);
    return [];
  }
}

/**
 * Resolve the email address to notify a request owner at, respecting their
 * preference. Both email notifiers (new-message fan-out and admin status-change)
 * need the same block — owner's dashboard_prefs + their email (auth.users isn't
 * readable without the admin client) — so it lives here once.
 *
 * `requiredPref` is the toggle the caller cares about (emailOnMessage /
 * emailOnStatus): the preference is checked FIRST and we short-circuit on an
 * opt-out, so an opted-out owner costs no getUserById round-trip. Returns the
 * email to send to, or null when the owner opted out / has no email / lookup
 * failed (caller simply skips the send).
 */
export async function getOwnerNotifyContext(
  ownerUserId: string,
  requiredPref: keyof NotificationPrefs,
): Promise<{ email: string } | null> {
  try {
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("dashboard_prefs")
      .eq("id", ownerUserId)
      .maybeSingle();
    const { notifications } = withDefaults(profile?.dashboard_prefs ?? null);
    if (!notifications[requiredPref]) return null; // opted out — skip the email lookup

    const { data, error } = await admin.auth.admin.getUserById(ownerUserId);
    if (error) {
      console.error("[notifications.ownerContext]", error.message);
      return null;
    }
    const email = data?.user?.email;
    return email ? { email } : null;
  } catch (error) {
    reportError("notifications.ownerContext", error);
    return null;
  }
}

export interface NewNotification {
  user_id: string;
  kind: "message" | "status_change" | "request_submitted" | "request_assigned";
  request_id: string;
  title: string;
  body?: string;
}

/**
 * Create notifications in bulk via the service-role client. One insert per
 * recipient, in a single round-trip. Non-fatal on failure — the primary
 * action (post message, change status) already succeeded.
 */
export async function createNotifications(entries: NewNotification[]): Promise<void> {
  if (entries.length === 0) return;
  try {
    const admin = createAdminClient();
    const { error } = await admin.from("notifications").insert(entries);
    if (error) reportError("data.notifications.create", error);
  } catch (error) {
    reportError("data.notifications.create", error);
  }
}
