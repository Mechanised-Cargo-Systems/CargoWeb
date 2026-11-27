"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { exportMyData, deleteMyAccount } from "@/app/portal/(app)/settings/actions";

/**
 * Data export + account delete surface. Both actions carry heavier friction
 * than normal mutations — export downloads a blob client-side, delete needs
 * the user to type DELETE to confirm. Neither can fire accidentally.
 */
export function DangerZone() {
  const { addToast } = useToast();
  const [isExporting, startExport] = useTransition();
  const [isDeleting, startDelete] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function handleExport() {
    startExport(async () => {
      const r = await exportMyData();
      if (!r.ok) {
        addToast({ variant: "error", message: r.error.message });
        return;
      }
      // Trigger client-side download without leaving the page.
      const blob = new Blob([r.data.payload], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = r.data.filename;
      a.click();
      URL.revokeObjectURL(url);
      addToast({ variant: "success", message: "Export downloaded." });
    });
  }

  function handleDelete() {
    if (confirmText !== "DELETE") {
      setDeleteError("Type DELETE in capitals to confirm.");
      return;
    }
    const fd = new FormData();
    fd.set("confirmation", confirmText);
    startDelete(async () => {
      const r = await deleteMyAccount(fd);
      if (!r.ok) setDeleteError(r.error.message);
      // Success path redirects server-side; nothing to do here.
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-card border border-line bg-surface p-5">
        <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute">DATA EXPORT</span>
        <p className="mt-2 text-[13px] leading-[1.5] font-normal text-mute">
          Download everything we have on you as one JSON file: your profile, all your requests, every message you
          sent, and metadata for every document you uploaded. Document files themselves stay in storage — ask us
          by email if you need those re-shared.
        </p>
        <Button type="button" variant="secondary" onClick={handleExport} disabled={isExporting} className="mt-3">
          {isExporting ? "Preparing…" : "Download my data"}
        </Button>
      </section>

      <section className="rounded-card border border-red/40 bg-wash/40 p-5">
        <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-redink">DELETE ACCOUNT</span>
        <p className="mt-2 text-[13px] leading-[1.5] font-normal text-ink">
          Permanently delete your account along with every request, message, and uploaded document. <b>This cannot
          be undone.</b> If you just want to stop receiving emails, change notification preferences above instead.
        </p>
        {!confirmOpen ? (
          <Button type="button" variant="ghost" onClick={() => setConfirmOpen(true)} className="mt-3">
            I want to delete my account →
          </Button>
        ) : (
          <div className="mt-3 flex flex-col gap-3 rounded-[12px] border border-red bg-surface p-4">
            <p className="text-[12.5px] leading-[1.45] font-semibold text-ink">
              Type <b className="font-mono text-redink">DELETE</b> to confirm.
            </p>
            <input
              value={confirmText}
              onChange={(e) => { setConfirmText(e.target.value); setDeleteError(null); }}
              className="rounded-input border border-line bg-sunk px-4 py-2.5 font-mono text-[13px] font-bold text-ink focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none"
              placeholder="DELETE"
              disabled={isDeleting}
              autoFocus
            />
            {deleteError && (
              <p role="alert" className="rounded-[10px] bg-wash px-3 py-2 text-[12px] font-semibold text-redink">
                {deleteError}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="primary" onClick={handleDelete} disabled={isDeleting || confirmText !== "DELETE"}>
                {isDeleting ? "Deleting…" : "Permanently delete"}
              </Button>
              <button
                type="button"
                onClick={() => { setConfirmOpen(false); setConfirmText(""); setDeleteError(null); }}
                className="cursor-pointer text-[12.5px] font-bold text-mute hover:text-redink"
                disabled={isDeleting}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
