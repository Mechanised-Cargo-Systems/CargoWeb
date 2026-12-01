"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/guards";
import type { ActionResult } from "@/app/portal/actions";

/**
 * User-facing mutations on their own notification list. Read policies on
 * `notifications` already scope to the viewer, so no additional WHERE
 * clauses are needed here — any `update` call that tries to touch another
 * user's row returns zero rows affected (RLS denies silently).
 */

export async function markNotificationRead(formData: FormData): Promise<ActionResult<null>> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase } = auth.data;

  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { ok: false, error: { message: "Missing id." } };

  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id);
  if (error) {
    console.error("[notifications.markRead]", error.message);
    return { ok: false, error: { message: "Couldn't mark as read." } };
  }
  revalidatePath("/portal", "layout");
  return { ok: true, data: null };
}

export async function markAllNotificationsRead(): Promise<ActionResult<null>> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase } = auth.data;

  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .is("read_at", null);
  if (error) {
    console.error("[notifications.markAllRead]", error.message);
    return { ok: false, error: { message: "Couldn't clear." } };
  }
  revalidatePath("/portal", "layout");
  return { ok: true, data: null };
}
