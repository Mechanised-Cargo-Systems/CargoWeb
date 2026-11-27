"use client";

import { useEffect } from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { cn } from "@/lib/cn";

/**
 * Lightweight TipTap composer for message threads. Narrower than the brief
 * editor (no headings, no quotes) — messages stay short. Output HTML is
 * sanitised server-side by `postMessage` before storage; this component
 * only cares about capturing the input.
 *
 * Uncontrolled over `value` on purpose: TipTap owns its content internally.
 * The parent holds the HTML via `onChange`, and the parent clears the editor
 * by bumping `resetKey` after a successful post.
 */
export function MessageComposer({
  placeholder,
  disabled,
  onChange,
  onSubmit,
  resetKey = 0,
  tone = "default",
}: {
  placeholder: string;
  disabled?: boolean;
  onChange: (html: string, isEmpty: boolean) => void;
  onSubmit?: () => void;
  resetKey?: number;
  tone?: "default" | "internal";
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false,
        blockquote: false,
        codeBlock: false,
        horizontalRule: false,
        link: { openOnClick: false, autolink: true },
      }),
      Placeholder.configure({ placeholder }),
    ],
    content: "",
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? "" : e.getHTML(), e.isEmpty),
    editorProps: {
      attributes: {
        class:
          "min-h-[72px] max-h-[200px] overflow-y-auto px-3.5 py-3 text-[14px] leading-[1.5] font-medium text-ink focus:outline-none [&_p]:m-0 [&_p+p]:mt-1.5 [&_ul]:my-1 [&_ol]:my-1 [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_strong]:font-bold [&_a]:text-redink [&_a]:underline",
      },
      handleKeyDown(_view, event) {
        // Ctrl/Cmd + Enter submits — matches the chat convention most people
        // already expect (Slack, Teams, Linear, GitHub comment boxes).
        // ProseMirror's keyDown handler still fires on a non-editable editor
        // (setEditable just drops contenteditable), so we have to re-check
        // the disabled flag ourselves — otherwise a second Ctrl+Enter during
        // the pending window posts a duplicate message.
        if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && onSubmit && !disabled) {
          event.preventDefault();
          onSubmit();
          return true;
        }
        return false;
      },
    },
    immediatelyRender: false,
  });

  // Clear the editor when the parent bumps resetKey (post-submit).
  useEffect(() => {
    if (!editor || resetKey === 0) return;
    editor.commands.clearContent();
  }, [editor, resetKey]);

  // Keep TipTap's own `editable` in sync with the parent's `disabled`.
  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [editor, disabled]);

  return (
    <div
      className={cn(
        "rounded-input border bg-sunk focus-within:shadow-[0_0_0_4px_var(--wash2)]",
        tone === "internal" ? "border-red focus-within:border-red" : "border-line focus-within:border-red",
        disabled && "opacity-60",
      )}
    >
      {editor && (
        <div className="flex flex-wrap items-center gap-1 border-b border-line px-2 py-1.5">
          <ComposerBtn active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()} disabled={disabled}>
            <b>B</b>
          </ComposerBtn>
          <ComposerBtn active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()} disabled={disabled}>
            <i>I</i>
          </ComposerBtn>
          <ComposerBtn active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()} disabled={disabled}>
            • List
          </ComposerBtn>
          <ComposerBtn active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()} disabled={disabled}>
            1. List
          </ComposerBtn>
          <span className="ml-auto text-[10px] leading-none font-medium text-mute">⌘↵ to send</span>
        </div>
      )}
      {editor ? (
        <EditorContent editor={editor} />
      ) : (
        <div className="min-h-[72px] px-3.5 py-3 text-[14px] text-mute">Loading…</div>
      )}
    </div>
  );
}

function ComposerBtn({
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
        "inline-flex min-w-7 cursor-pointer items-center justify-center rounded-[6px] px-1.5 py-1 text-[11.5px] leading-none font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 " +
        (active ? "bg-red text-white" : "text-ink hover:bg-sunk hover:text-redink")
      }
    >
      {children}
    </button>
  );
}

// Explicit re-export — makes it clear this is a type-only consumer path.
export type MessageComposerEditor = Editor;
