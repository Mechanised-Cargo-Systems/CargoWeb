"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Button } from "@/components/ui/Button";
import { updateBrief } from "@/app/portal/(app)/requests/[id]/actions";
import { useToast } from "@/components/ui/Toast";

/**
 * TipTap rich-text editor for the cargo brief. Minimal extensions — starter
 * kit (bold, italic, lists, headings, undo/redo) + placeholder + autolink.
 * The output is HTML, which we store in `requests.cargo_summary` for display
 * both here and on the public /quote-request email.
 *
 * Why TipTap over a raw textarea: briefs frequently include lists ("Contains:
 * A, B, C"), hyperlinks (to the supplier's product page), and basic emphasis
 * ("URGENT — needs clearing by Monday"). Markdown would work too, but the
 * ops team reads the raw HTML in their email client and formatted text just
 * carries over.
 */
export function BriefEditor({ requestId, initialHtml }: { requestId: string; initialHtml: string }) {
  const router = useRouter();
  const { addToast } = useToast();
  const [isDirty, setIsDirty] = useState(false);
  const [isPending, startTransition] = useTransition();

  const editor = useEditor({
    // StarterKit v3 bundles `link` by default, so we configure it through
    // StarterKit rather than adding `@tiptap/extension-link` separately (which
    // would duplicate the extension and log a warning).
    extensions: [
      StarterKit.configure({
        link: { openOnClick: false, autolink: true },
      }),
      Placeholder.configure({ placeholder: "Describe the cargo — contents, packaging, pallets, any special handling. Add any HS codes you know." }),
    ],
    content: initialHtml || "",
    onUpdate: () => setIsDirty(true),
    editorProps: {
      attributes: {
        class: "min-h-[140px] px-4 py-3 text-[14px] leading-[1.6] font-normal text-ink focus:outline-none [&_p]:my-2 [&_ul]:my-2 [&_ol]:my-2 [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_strong]:font-bold [&_a]:text-redink [&_a]:underline",
      },
    },
    // SSR-safe: TipTap would try to attach to a missing DOM node on the server.
    immediatelyRender: false,
  });

  function save() {
    if (!editor) return;
    const html = editor.isEmpty ? "" : editor.getHTML();
    startTransition(async () => {
      const fd = new FormData();
      fd.set("requestId", requestId);
      fd.set("brief", html);
      const r = await updateBrief(fd);
      if (!r.ok) {
        addToast({ variant: "error", message: r.error.message });
        return;
      }
      setIsDirty(false);
      addToast({ variant: "success", message: "Brief saved." });
      router.refresh();
    });
  }

  // While TipTap mounts (immediatelyRender is false for SSR-safety), render a
  // stable skeleton that matches the final shell so the section doesn't pop
  // in — the old `return null` caused a visible flash on first open.
  if (!editor) {
    return (
      <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-5">
        <header className="flex items-baseline justify-between gap-3">
          <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute">CARGO BRIEF</span>
        </header>
        <div className="h-9 border-b border-line" aria-hidden="true" />
        <div className="min-h-[140px] rounded-input border border-line bg-sunk px-4 py-3 text-[14px] leading-[1.6] font-normal text-mute" aria-busy="true">
          <span className="opacity-60">{initialHtml ? "Opening saved brief…" : "Loading editor…"}</span>
        </div>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-5">
      <header className="flex items-baseline justify-between gap-3">
        <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute">CARGO BRIEF</span>
        {isDirty && <span className="text-[11px] font-bold text-redink">Unsaved changes</span>}
      </header>

      {/* Tiny toolbar — keep it tight; the editor is the hero, not the chrome. */}
      <div className="flex flex-wrap items-center gap-1 border-b border-line pb-2">
        <ToolbarButton active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>
          <b>B</b>
        </ToolbarButton>
        <ToolbarButton active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <i>I</i>
        </ToolbarButton>
        <ToolbarButton active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          • List
        </ToolbarButton>
        <ToolbarButton active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          1. List
        </ToolbarButton>
        <ToolbarButton active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
          H
        </ToolbarButton>
        <span className="mx-1 h-4 w-px bg-line" aria-hidden="true" />
        <ToolbarButton onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()}>
          ↶
        </ToolbarButton>
        <ToolbarButton onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()}>
          ↷
        </ToolbarButton>
      </div>

      <div className="rounded-input border border-line bg-sunk">
        <EditorContent editor={editor} />
      </div>

      <div className="flex items-center gap-3">
        <Button type="button" variant="primary" onClick={save} disabled={isPending || !isDirty}>
          {isPending ? "Saving…" : "Save brief"}
        </Button>
        {isDirty && (
          <button
            type="button"
            onClick={() => { editor.commands.setContent(initialHtml || ""); setIsDirty(false); }}
            className="cursor-pointer text-[12.5px] font-bold text-mute hover:text-redink"
            disabled={isPending}
          >
            Discard changes
          </button>
        )}
      </div>
    </section>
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
