"use client";

import { useEffect, useState, useTransition, type ChangeEvent, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { uploadDocument, deleteDocument } from "@/app/portal/(app)/requests/[id]/actions";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/cn";

/**
 * Documents panel — drop-zone uploader + list of uploaded files for one
 * request. Each file row shows filename / size / uploader date; clicking it
 * opens the file in a new tab via a short-lived signed URL fetched from
 * the parent server component.
 *
 * Deliberately flat (no folders): shipping docs rarely nest, and a flat
 * list sorted by upload time maps to how people hand paperwork around.
 */

export interface DocumentItem {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export function DocumentsPanel({ requestId, initial }: { requestId: string; initial: DocumentItem[] }) {
  const router = useRouter();
  const { addToast } = useToast();
  const [items, setItems] = useState<DocumentItem[]>(initial);
  const [isPending, startTransition] = useTransition();
  const [dragOver, setDragOver] = useState(false);

  // Sync local state when the parent re-renders with fresh data (e.g. after
  // `router.refresh()`). Without this, the local array would drift from the
  // server after an upload/delete. Overriding the compiler warning: the
  // alternative (derive items from the prop directly) would force us to lift
  // optimistic UI into the parent, which is worse.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(initial);
  }, [initial]);

  function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    startTransition(async () => {
      for (const file of files) {
        const fd = new FormData();
        fd.set("requestId", requestId);
        fd.set("file", file);
        fd.set("stamp", String(Date.now()));
        const r = await uploadDocument(fd);
        if (!r.ok) {
          addToast({ variant: "error", message: r.error.message });
          continue;
        }
        addToast({ variant: "success", message: `Uploaded ${file.name}` });
      }
      // revalidatePath on the action side bumps the server cache; router
      // refresh re-renders the detail page in place, re-running the server
      // component to pick up the new rows. No full page reload needed.
      router.refresh();
    });
  }

  function onInputChange(e: ChangeEvent<HTMLInputElement>) {
    handleFiles(e.target.files);
    e.target.value = ""; // allow re-selecting the same file
  }

  function onDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete ${name}? This can't be undone.`)) return;
    const fd = new FormData();
    fd.set("id", id);
    fd.set("requestId", requestId);
    startTransition(async () => {
      const r = await deleteDocument(fd);
      if (!r.ok) {
        addToast({ variant: "error", message: r.error.message });
        return;
      }
      setItems((prev) => prev.filter((d) => d.id !== id));
      addToast({ variant: "success", message: `Deleted ${name}` });
    });
  }

  return (
    <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-5">
      <header className="flex items-baseline justify-between gap-3">
        <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute">DOCUMENTS</span>
        <span className="text-[11px] font-medium text-mute">{items.length} file{items.length === 1 ? "" : "s"}</span>
      </header>

      <label
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-1.5 rounded-card-sm border border-dashed px-4 py-5 text-center transition-colors",
          dragOver ? "border-red bg-wash" : "border-line bg-sunk/40 hover:border-red",
          isPending && "opacity-60",
        )}
      >
        <span className="text-[13.5px] leading-tight font-extrabold text-ink">
          {isPending ? "Uploading…" : "Drop PDFs, images, or Office files here"}
        </span>
        <span className="text-[11.5px] font-normal text-mute">or click to pick · 25 MB max per file</span>
        <input
          type="file"
          className="hidden"
          multiple
          disabled={isPending}
          onChange={onInputChange}
          accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.csv,.txt"
        />
      </label>

      {items.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {items.map((doc) => (
            <li key={doc.id} className="flex items-center justify-between gap-3 rounded-[12px] bg-sunk px-3 py-2.5">
              <div className="flex min-w-0 flex-col">
                {/* Stable URL — the route generates a fresh short-lived
                    signed URL on each click, so links in a tab left open for
                    hours still work. */}
                <a
                  href={`/api/portal/documents/${doc.id}/download`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate text-[13px] leading-tight font-bold text-ink no-underline hover:text-redink hover:underline"
                >
                  {doc.filename}
                </a>
                <span className="text-[11px] font-medium text-mute">
                  {formatBytes(doc.sizeBytes)} · {new Date(doc.uploadedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                </span>
              </div>
              <Button type="button" variant="ghost" onClick={() => handleDelete(doc.id, doc.filename)} disabled={isPending}>
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
