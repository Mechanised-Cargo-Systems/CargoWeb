"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { createAdvisory, updateAdvisory } from "@/app/portal/(app)/admin/advisories/actions";

/**
 * One form, two modes: create (no `initial`) and edit (initial row passed in).
 * The server actions do the real validation + sanitisation; this form just
 * captures the inputs and shows errors. TipTap output goes into a hidden
 * field named `body_html` which the actions parse directly.
 *
 * Why not two separate forms: title/summary/tag/slug/body are identical
 * across both flows; a single component means the edit form picks up any
 * create-form improvement automatically.
 */
export interface AdvisoryInitial {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body_html: string;
  tag: string | null;
}

export function AdvisoryForm({ initial }: { initial?: AdvisoryInitial }) {
  const router = useRouter();
  const { addToast } = useToast();
  const isEdit = Boolean(initial);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [summary, setSummary] = useState(initial?.summary ?? "");
  const [tag, setTag] = useState(initial?.tag ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: { openOnClick: false, autolink: true } }),
      Placeholder.configure({
        placeholder:
          "Full advisory text. Use lists for multi-step changes, headings to break up long notices, and links to source documents (TRA circular, TPA PDF, etc.).",
      }),
    ],
    content: initial?.body_html ?? "",
    editorProps: {
      attributes: {
        class:
          "min-h-[220px] max-h-[480px] overflow-y-auto px-4 py-3 text-[14px] leading-[1.6] font-normal text-ink focus:outline-none [&_p]:my-2 [&_h2]:text-[18px] [&_h2]:font-extrabold [&_h2]:mt-4 [&_h3]:text-[15.5px] [&_h3]:font-extrabold [&_h3]:mt-3 [&_ul]:my-2 [&_ol]:my-2 [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_strong]:font-bold [&_a]:text-redink [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-line [&_blockquote]:pl-3 [&_blockquote]:text-mute",
      },
    },
    immediatelyRender: false,
  });

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!editor) {
      // TipTap uses `immediatelyRender: false` for SSR-safety, so the editor
      // mounts a frame or two late. A fast admin who hits Enter on the title
      // field before mount would otherwise get zero feedback — silent fail
      // reads as a broken endpoint. Say what's happening and let them retry.
      setError({ message: "Editor still loading — please try again in a moment." });
      return;
    }
    const body_html = editor.isEmpty ? "" : editor.getHTML();
    if (!title.trim()) {
      setError({ message: "Title is required.", field: "title" });
      return;
    }
    if (!summary.trim()) {
      setError({ message: "Summary is required.", field: "summary" });
      return;
    }
    if (!body_html.trim() || editor.isEmpty) {
      setError({ message: "Write the advisory body before saving.", field: "body_html" });
      return;
    }

    const fd = new FormData();
    fd.set("title", title.trim());
    fd.set("summary", summary.trim());
    fd.set("body_html", body_html);
    if (tag.trim()) fd.set("tag", tag.trim());
    if (slug.trim()) fd.set("slug", slug.trim());

    startTransition(async () => {
      if (isEdit && initial) {
        fd.set("id", initial.id);
        const r = await updateAdvisory(fd);
        if (!r.ok) {
          setError(r.error);
          return;
        }
        addToast({ variant: "success", message: "Advisory saved." });
        router.refresh();
      } else {
        const r = await createAdvisory(fd);
        if (!r.ok) {
          setError(r.error);
          return;
        }
        addToast({ variant: "success", message: "Draft created. Publish when ready." });
        router.push(`/portal/admin/advisories/${r.data.id}/edit`);
      }
    });
  }

  const FIELD =
    "rounded-input border border-line bg-sunk px-4 py-3 text-[14.5px] leading-none font-medium text-ink placeholder:text-mute focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none disabled:opacity-60";
  const LABEL = "text-[11px] leading-none font-bold tracking-[0.08em] text-mute";

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_200px]">
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>TITLE *</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={FIELD}
            placeholder="e.g. TRA circular on new transit bond requirements"
            required
            disabled={isPending}
            maxLength={200}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>TAG (OPTIONAL)</span>
          <input
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            className={FIELD}
            placeholder="customs · port · border"
            disabled={isPending}
            maxLength={60}
          />
        </label>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>SUMMARY * (1-2 sentences for the list card)</span>
        <textarea
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          className={FIELD + " min-h-[64px] leading-[1.5]"}
          placeholder="What changed and who it affects. Keep it short — the body has the detail."
          required
          disabled={isPending}
          maxLength={500}
          rows={2}
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>SLUG (OPTIONAL — auto-generated from title)</span>
        <input
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          className={FIELD + " font-mono"}
          placeholder="e.g. tra-circular-transit-bond-2026"
          disabled={isPending}
          maxLength={80}
        />
      </label>

      <div className="flex flex-col gap-2">
        <span className={LABEL}>BODY *</span>
        <div className="rounded-input border border-line bg-surface">
          {editor ? (
            <>
              <div className="flex flex-wrap items-center gap-1 border-b border-line bg-sunk/40 p-1.5">
                <ToolbarButton active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>
                  <b>B</b>
                </ToolbarButton>
                <ToolbarButton active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>
                  <i>I</i>
                </ToolbarButton>
                <ToolbarButton active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
                  H2
                </ToolbarButton>
                <ToolbarButton active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
                  H3
                </ToolbarButton>
                <ToolbarButton active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}>
                  • List
                </ToolbarButton>
                <ToolbarButton active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
                  1. List
                </ToolbarButton>
                <ToolbarButton active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
                  &ldquo;Quote
                </ToolbarButton>
                <span className="mx-1 h-4 w-px bg-line" aria-hidden="true" />
                <ToolbarButton onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()}>
                  ↶
                </ToolbarButton>
                <ToolbarButton onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()}>
                  ↷
                </ToolbarButton>
              </div>
              <EditorContent editor={editor} />
            </>
          ) : (
            <div className="min-h-[220px] px-4 py-3 text-[14px] text-mute">Loading editor…</div>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-[12px] bg-wash px-3 py-2 text-[12.5px] font-semibold text-redink">
          {error.message}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="primary" disabled={isPending || !editor}>
          {isPending ? "Saving…" : !editor ? "Loading…" : isEdit ? "Save changes" : "Create draft"}
        </Button>
        <span className="text-[11.5px] leading-[1.4] font-normal text-mute">
          {isEdit ? "Changes save immediately. Use Publish / Unpublish from the list to control visibility." : "New advisories start as drafts — publish from the list once you're happy."}
        </span>
      </div>
    </form>
  );
}

function ToolbarButton({
  children,
  onClick,
  active,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={
        "inline-flex min-w-7 cursor-pointer items-center justify-center rounded-[8px] px-2 py-1 text-[12px] leading-none font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 " +
        (active ? "bg-red text-white" : "text-ink hover:bg-sunk hover:text-redink")
      }
    >
      {children}
    </button>
  );
}
