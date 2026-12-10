"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { submitDraft, archiveRequest } from "@/app/portal/(app)/requests/actions";
import type { ActionResult } from "@/app/portal/actions";
import type { RequestStatus } from "@/lib/supabase/types";

/**
 * "Submit to ops" / "Archive" buttons on the request detail page. A client
 * component (rather than a bare `<form action>`) so a failed action — terms
 * not accepted, request already moved on, not yours — shows a toast instead
 * of silently doing nothing. The offered transitions mirror the database
 * rules in migration 20261210000001: draft → submitted, and any open request
 * → archived (owners can't un-archive, hence the confirm).
 */
export function RequestOwnerActions({ requestId, status }: { requestId: string; status: RequestStatus }) {
  const router = useRouter();
  const { addToast } = useToast();
  const [isPending, startTransition] = useTransition();

  const canSubmit = status === "draft";
  const canArchive = status !== "archived" && status !== "completed";
  if (!canSubmit && !canArchive) return null;

  function run(action: (fd: FormData) => Promise<ActionResult<null>>, success: string) {
    const fd = new FormData();
    fd.set("id", requestId);
    startTransition(async () => {
      const r = await action(fd);
      if (!r.ok) {
        addToast({ variant: "error", message: r.error.message });
        return;
      }
      addToast({ variant: "success", message: success });
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canSubmit && (
        <Button type="button" variant="primary" disabled={isPending} onClick={() => run(submitDraft, "Submitted to the MCS team.")}>
          {isPending ? "Working…" : "Submit to ops"}
        </Button>
      )}
      {canArchive && (
        <Button
          type="button"
          variant="secondary"
          disabled={isPending}
          onClick={() => {
            if (!confirm("Archive this request? Only the MCS team can reopen it.")) return;
            run(archiveRequest, "Request archived.");
          }}
        >
          Archive
        </Button>
      )}
    </div>
  );
}
