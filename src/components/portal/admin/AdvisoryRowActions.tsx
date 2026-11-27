"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import {
  publishAdvisory,
  unpublishAdvisory,
  deleteAdvisory,
} from "@/app/portal/(app)/admin/advisories/actions";

/**
 * Inline row actions on the admin advisories list — edit link + publish /
 * unpublish toggle + delete (with type-DELETE confirm). Nothing destructive
 * can fire from a single click.
 */
export function AdvisoryRowActions({
  id,
  slug,
  title,
  published,
}: {
  id: string;
  slug: string;
  title: string;
  published: boolean;
}) {
  const router = useRouter();
  const { addToast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [error, setError] = useState<string | null>(null);

  function togglePublish() {
    const fd = new FormData();
    fd.set("id", id);
    startTransition(async () => {
      const r = published ? await unpublishAdvisory(fd) : await publishAdvisory(fd);
      if (!r.ok) {
        addToast({ variant: "error", message: r.error.message });
        return;
      }
      addToast({ variant: "success", message: published ? "Unpublished." : "Published." });
      router.refresh();
    });
  }

  function handleDelete() {
    if (confirmText !== "DELETE") {
      setError("Type DELETE in capitals to confirm.");
      return;
    }
    const fd = new FormData();
    fd.set("id", id);
    fd.set("confirmation", confirmText);
    startTransition(async () => {
      const r = await deleteAdvisory(fd);
      if (!r.ok) setError(r.error.message);
      // Success path redirects server-side.
    });
  }

  return (
    <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
      <div className="flex flex-wrap items-center gap-2">
        {published && (
          <Link
            href={`/portal/advisories/${slug}`}
            className="inline-flex items-center rounded-pill border border-line bg-surface px-3 py-1.5 text-[11.5px] leading-none font-extrabold text-ink no-underline hover:border-red hover:text-redink"
          >
            View
          </Link>
        )}
        <Link
          href={`/portal/admin/advisories/${id}/edit`}
          className="inline-flex items-center rounded-pill border border-line bg-surface px-3 py-1.5 text-[11.5px] leading-none font-extrabold text-ink no-underline hover:border-red hover:text-redink"
        >
          Edit
        </Link>
        <button
          type="button"
          onClick={togglePublish}
          disabled={isPending}
          className="inline-flex cursor-pointer items-center rounded-pill border border-red bg-red px-3 py-1.5 text-[11.5px] leading-none font-extrabold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {isPending ? "…" : published ? "Unpublish" : "Publish"}
        </button>
        <button
          type="button"
          onClick={() => setConfirmOpen((v) => !v)}
          disabled={isPending}
          className="inline-flex cursor-pointer items-center rounded-pill border border-line bg-surface px-3 py-1.5 text-[11.5px] leading-none font-extrabold text-mute hover:border-red hover:text-redink disabled:opacity-50"
        >
          Delete
        </button>
      </div>
      {confirmOpen && (
        <div className="flex w-full max-w-sm flex-col gap-2 rounded-[12px] border border-red bg-surface p-3">
          <p className="text-[12px] leading-[1.45] font-semibold text-ink">
            Delete <b className="text-redink">{title}</b>? This is permanent.
          </p>
          <input
            value={confirmText}
            onChange={(e) => { setConfirmText(e.target.value); setError(null); }}
            placeholder="Type DELETE"
            className="rounded-input border border-line bg-sunk px-3 py-2 font-mono text-[12.5px] font-bold text-ink focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none"
            disabled={isPending}
            autoFocus
          />
          {error && <p role="alert" className="text-[11.5px] font-semibold text-redink">{error}</p>}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="primary"
              onClick={handleDelete}
              disabled={isPending || confirmText !== "DELETE"}
            >
              {isPending ? "Deleting…" : "Permanently delete"}
            </Button>
            <button
              type="button"
              onClick={() => { setConfirmOpen(false); setConfirmText(""); setError(null); }}
              className="cursor-pointer text-[12px] font-bold text-mute hover:text-redink"
              disabled={isPending}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
