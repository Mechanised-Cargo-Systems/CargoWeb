"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { adminChangeStatus, adminClaim, adminUnassign } from "@/app/portal/(app)/admin/actions";
import { STATUS_LABELS } from "@/lib/data/requests.constants";
import type { RequestStatus } from "@/lib/supabase/types";

const SELECTABLE_STATUSES: RequestStatus[] = [
  "submitted",
  "in_review",
  "quoted",
  "confirmed",
  "in_transit",
  "completed",
  "archived",
];

/**
 * Admin-only controls shown on the request detail page. Status picker,
 * claim/unassign buttons. Only mounts when the viewer is admin — the
 * parent server component doesn't render this for regular users.
 */
export function AdminControls({
  requestId,
  currentStatus,
  isClaimed,
  claimedByMe,
  claimedEmail,
}: {
  requestId: string;
  currentStatus: RequestStatus;
  isClaimed: boolean;
  claimedByMe: boolean;
  claimedEmail: string | null;
}) {
  const router = useRouter();
  const { addToast } = useToast();
  const [isPending, startTransition] = useTransition();

  function change(action: (fd: FormData) => Promise<{ ok: boolean; error?: { message: string } }>, extras: Record<string, string>) {
    const fd = new FormData();
    fd.set("requestId", requestId);
    Object.entries(extras).forEach(([k, v]) => fd.set(k, v));
    startTransition(async () => {
      const r = await action(fd);
      if (!r.ok) addToast({ variant: "error", message: r.error?.message ?? "Action failed." });
      else router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-card border border-red/40 bg-wash/40 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-redink">ADMIN CONTROLS</span>
        <span className="text-[11px] font-medium text-mute">
          {isClaimed ? (claimedByMe ? "Claimed by you" : `Claimed by ${claimedEmail ?? "someone"}`) : "Unassigned"}
        </span>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-[11px] leading-none font-bold tracking-[0.08em] text-mute">STATUS</span>
        <select
          value={currentStatus}
          disabled={isPending}
          onChange={(e) => change(adminChangeStatus, { status: e.target.value })}
          className="rounded-input border border-line bg-surface px-3 py-2 text-[13.5px] leading-none font-bold text-ink focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none"
        >
          {SELECTABLE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-wrap items-center gap-2">
        {!isClaimed && (
          <Button type="button" variant="primary" disabled={isPending} onClick={() => change(adminClaim, {})}>
            Claim
          </Button>
        )}
        {isClaimed && !claimedByMe && (
          <Button type="button" variant="secondary" disabled={isPending} onClick={() => change(adminClaim, {})}>
            Reassign to me
          </Button>
        )}
        {isClaimed && (
          <Button type="button" variant="ghost" disabled={isPending} onClick={() => change(adminUnassign, {})}>
            Unassign
          </Button>
        )}
      </div>
    </div>
  );
}
