"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { FREIGHT_MODES, SHIPMENT_DIRECTIONS } from "@/lib/freight";
import type { Json } from "@/lib/supabase/types";
import type { ActionResult } from "@/app/portal/actions";

/**
 * Server actions for requests. Validation at every boundary; RLS at the DB
 * layer stops any "forgot to scope by user" bug from exposing data.
 *
 * Status transitions beyond `submitted` are admin-only — enforced in the RLS
 * policy, not here, so even a bypassed action can't change them. These
 * actions only move `draft → submitted`, `anything → archived (owner)`.
 */

const CreateSchema = z.object({
  title: z.string().trim().min(3, "Give the request a short title.").max(120),
  direction: z.enum(SHIPMENT_DIRECTIONS).optional().nullable(),
  mode: z.enum(FREIGHT_MODES).optional().nullable(),
  origin: z.string().trim().max(200).optional().nullable(),
  destination: z.string().trim().max(200).optional().nullable(),
  incoterm: z.string().trim().max(10).optional().nullable(),
  cargoSummary: z.string().trim().max(2000).optional().nullable(),
  cargoValueUsd: z.coerce.number().finite().nonnegative().optional().nullable(),
  submit: z.coerce.boolean().optional(),
});

export async function createRequest(formData: FormData): Promise<ActionResult<{ id: string }>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: { message: "Portal isn't configured yet — try again shortly." } };
  }

  // Pull every value, coercing empties to undefined so Zod `.optional()` branches work.
  const payload = {
    title: formData.get("title"),
    direction: formData.get("direction") || undefined,
    mode: formData.get("mode") || undefined,
    origin: formData.get("origin") || undefined,
    destination: formData.get("destination") || undefined,
    incoterm: formData.get("incoterm") || undefined,
    cargoSummary: formData.get("cargoSummary") || undefined,
    cargoValueUsd: formData.get("cargoValueUsd") || undefined,
    submit: formData.get("submit") || undefined,
  };
  const parsed = CreateSchema.safeParse(payload);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return { ok: false, error: { message: first?.message ?? "Invalid input.", field: String(first?.path?.[0] ?? "") } };
  }

  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return { ok: false, error: { message: "You're signed out. Please sign in again." } };
  }

  const { title, direction, mode, origin, destination, incoterm, cargoSummary, cargoValueUsd, submit } = parsed.data;

  // Terms gate — only applies when SUBMITTING. Drafts are private to the
  // creator and don't trigger any ops workflow, so they're allowed either
  // way. The dashboard banner is the first-touch prompt; this is the
  // belt-and-braces check.
  if (submit) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("terms_accepted_at")
      .eq("id", userData.user.id)
      .maybeSingle();
    if (!profile?.terms_accepted_at) {
      return {
        ok: false,
        error: {
          message: "Please accept the Terms & Privacy on the dashboard before submitting your first request. (You can still Save as draft.)",
        },
      };
    }
  }

  const { data, error } = await supabase
    .from("requests")
    .insert({
      created_by: userData.user.id,
      status: submit ? "submitted" : "draft",
      title,
      direction: direction ?? null,
      mode: mode ?? null,
      origin: origin || null,
      destination: destination || null,
      incoterm: incoterm || null,
      cargo_summary: cargoSummary || null,
      cargo_value_usd: cargoValueUsd ?? null,
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error("[requests.create] insert error:", error?.message);
    return { ok: false, error: { message: "Couldn't create that request — try again, or email us if it keeps failing." } };
  }

  // Append-only audit trail — works via the SECURITY DEFINER function so the
  // table itself stays locked to app-level INSERTs. Non-fatal on failure.
  await writeAudit(supabase, submit ? "request.submitted" : "request.drafted", data.id, { title });

  revalidatePath("/portal/requests");
  revalidatePath("/portal/dashboard");
  redirect(`/portal/requests/${data.id}`);
}

export async function submitDraft(formData: FormData): Promise<ActionResult<null>> {
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { ok: false, error: { message: "Missing request id." } };

  const supabase = await createClient();
  const { error } = await supabase.from("requests").update({ status: "submitted" }).eq("id", id);
  if (error) {
    console.error("[requests.submitDraft]", error.message);
    return { ok: false, error: { message: "Couldn't submit — refresh and try again." } };
  }
  await writeAudit(supabase, "request.submitted", id);
  revalidatePath(`/portal/requests/${id}`);
  revalidatePath("/portal/requests");
  return { ok: true, data: null };
}

export async function archiveRequest(formData: FormData): Promise<ActionResult<null>> {
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { ok: false, error: { message: "Missing request id." } };

  const supabase = await createClient();
  const { error } = await supabase.from("requests").update({ status: "archived" }).eq("id", id);
  if (error) {
    console.error("[requests.archive]", error.message);
    return { ok: false, error: { message: "Couldn't archive — you can only archive your own requests." } };
  }
  await writeAudit(supabase, "request.archived", id);
  revalidatePath(`/portal/requests/${id}`);
  revalidatePath("/portal/requests");
  return { ok: true, data: null };
}

/**
 * Thin wrapper around the SECURITY DEFINER `write_audit` RPC. Centralised so
 * the caller doesn't have to repeat the target_type + null-metadata noise,
 * and so the "audit failures don't fail the primary action" rule is applied
 * uniformly — one try/catch, one warning, never a thrown error up the stack.
 */
async function writeAudit(
  supabase: Awaited<ReturnType<typeof createClient>>,
  action: string,
  requestId: string,
  metadata?: Record<string, Json | undefined>,
) {
  try {
    const { error } = await supabase.rpc("write_audit", {
      action,
      target_type: "request",
      target_id: requestId,
      ...(metadata ? { metadata: metadata as Json } : {}),
    });
    if (error) console.warn("[audit]", action, error.message);
  } catch (error) {
    console.warn("[audit]", action, error);
  }
}
