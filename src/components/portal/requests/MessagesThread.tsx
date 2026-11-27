"use client";

import { useCallback, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { postMessage } from "@/app/portal/(app)/requests/[id]/actions";
import { MessageComposer } from "./MessageComposer";
import { cn } from "@/lib/cn";

export interface MessageItem {
  id: string;
  body_html: string;
  author_id: string;
  created_at: string;
  is_internal: boolean;
  parent_id: string | null;
}

/**
 * Threaded conversation on a request. Newest at the bottom. One level of
 * nesting: a reply to a reply flattens to the top of its sub-thread (the
 * server action enforces this so the UI can trust parent_id to be top-level
 * or null).
 *
 * Alignment rule:
 *   - Author === viewer → right side, red fill.
 *   - Internal note → left side, amber accent, "INTERNAL" badge. Only
 *     visible to admins; RLS hides the row from regular users at the DB
 *     layer, and the UI still renders a visual flag so admins can't
 *     accidentally send-in-public what they meant as an internal aside.
 *   - Everyone else → left side, muted fill.
 *
 * The "Internal note" toggle on the composer only shows for admins — the
 * parent server page passes `isAdmin` based on `is_admin()` RPC.
 */
export function MessagesThread({
  requestId,
  currentUserId,
  isAdmin,
  initial,
}: {
  requestId: string;
  currentUserId: string;
  isAdmin: boolean;
  initial: MessageItem[];
}) {
  const router = useRouter();
  const bodyRef = useRef<string>("");
  const [isEmpty, setIsEmpty] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const [isInternal, setIsInternal] = useState(false);
  const [replyTo, setReplyTo] = useState<MessageItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleComposerChange = useCallback((html: string, nowEmpty: boolean) => {
    bodyRef.current = html;
    setIsEmpty(nowEmpty);
  }, []);

  // When the admin clicks Reply, drop any sticky `isInternal` state — the
  // checkbox is hidden in reply mode, so a value left over from a previous
  // top-level draft would silently mark the reply as internal (RLS would
  // then hide it from the request owner). Server also forces inheritance
  // from the parent; this is the UX half of that fix.
  const startReply = useCallback((message: MessageItem) => {
    setReplyTo(message);
    setIsInternal(false);
  }, []);

  // Group messages into parent → children so the render can walk in one pass.
  // Ordered by creation time already from the server — we preserve that for
  // both the top-level list and each child list.
  //
  // Orphan handling: a reply whose `parent_id` references a row NOT in
  // `initial` (e.g. the parent was an internal note filtered out by RLS)
  // gets promoted to top-level so it still renders. The server action now
  // inherits `is_internal` from the parent so this path should rarely fire,
  // but the fallback guarantees no message is ever silently dropped.
  const grouped = useMemo(() => {
    const present = new Set(initial.map((m) => m.id));
    const topLevel: MessageItem[] = [];
    const childrenByParent = new Map<string, MessageItem[]>();
    for (const m of initial) {
      if (!m.parent_id || !present.has(m.parent_id)) {
        topLevel.push(m);
      } else {
        const list = childrenByParent.get(m.parent_id) ?? [];
        list.push(m);
        childrenByParent.set(m.parent_id, list);
      }
    }
    return topLevel.map((p) => ({ parent: p, children: childrenByParent.get(p.id) ?? [] }));
  }, [initial]);

  const submit = useCallback(() => {
    // Guard against double-submit: Ctrl+Enter during the pending window
    // would otherwise fire a second startTransition before the first one's
    // success handler clears `bodyRef`, producing duplicate messages +
    // duplicate notifications. React's own transition queue doesn't merge
    // them because they're triggered through different paths (keyboard +
    // click).
    if (isPending) return;
    setError(null);
    const html = bodyRef.current.trim();
    if (!html) return;
    startTransition(async () => {
      const fd = new FormData();
      fd.set("requestId", requestId);
      fd.set("body", html);
      if (isAdmin && isInternal) fd.set("isInternal", "true");
      if (replyTo) fd.set("parentId", replyTo.id);
      const r = await postMessage(fd);
      if (!r.ok) {
        setError(r.error.message);
        return;
      }
      bodyRef.current = "";
      setIsEmpty(true);
      setResetKey((k) => k + 1);
      setIsInternal(false);
      setReplyTo(null);
      router.refresh();
    });
  }, [requestId, isAdmin, isInternal, replyTo, router, isPending]);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    submit();
  }

  return (
    <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-5">
      <header className="flex items-baseline justify-between gap-3">
        <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute">THREAD</span>
        <span className="text-[11px] font-medium text-mute">{initial.length} message{initial.length === 1 ? "" : "s"}</span>
      </header>

      {grouped.length === 0 ? (
        <p className="rounded-[12px] bg-sunk/50 p-4 text-[13px] leading-[1.5] font-normal text-mute">
          No messages yet. Drop a note below — the MCS ops team gets a notification the moment you post.
        </p>
      ) : (
        <ol className="flex flex-col gap-3">
          {grouped.map(({ parent, children }) => (
            <li key={parent.id} className="flex flex-col gap-1.5">
              <MessageBubble m={parent} currentUserId={currentUserId} onReply={startReply} />
              {children.length > 0 && (
                <ol className="ml-4 flex flex-col gap-1.5 border-l-2 border-line pl-3 sm:ml-6">
                  {children.map((child) => (
                    <li key={child.id}>
                      <MessageBubble m={child} currentUserId={currentUserId} onReply={startReply} />
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ))}
        </ol>
      )}

      {replyTo && (
        <div className="flex items-baseline justify-between gap-3 rounded-[12px] bg-wash px-3 py-2">
          <span className="min-w-0 truncate text-[12px] leading-tight font-semibold text-redink">
            Replying to {replyTo.author_id === currentUserId ? "yourself" : "message"}: &ldquo;
            {snippet(replyTo.body_html)}&rdquo;
          </span>
          <button
            type="button"
            onClick={() => setReplyTo(null)}
            className="shrink-0 cursor-pointer text-[11.5px] font-bold text-mute hover:text-redink"
          >
            Cancel
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-1 flex flex-col gap-2">
        <MessageComposer
          placeholder={
            replyTo
              ? "Write your reply — bold, italic, lists, links supported…"
              : isInternal
                ? "Internal note — visible to admins only. Markdown-style formatting supported."
                : "Type your message — bold, italic, lists, links supported…"
          }
          disabled={isPending}
          onChange={handleComposerChange}
          onSubmit={submit}
          resetKey={resetKey}
          tone={isInternal ? "internal" : "default"}
        />
        {error && (
          <p role="alert" className="rounded-[12px] bg-wash px-3 py-2 text-[12.5px] font-semibold text-redink">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="primary" disabled={isPending || isEmpty}>
            {isPending
              ? "Posting…"
              : replyTo
                ? "Post reply →"
                : isInternal
                  ? "Post internal note"
                  : "Post message →"}
          </Button>
          {isAdmin && !replyTo && (
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12.5px] font-bold text-mute">
              <input
                type="checkbox"
                checked={isInternal}
                onChange={(e) => setIsInternal(e.target.checked)}
                disabled={isPending}
                className="accent-red"
              />
              Internal note (admins only)
            </label>
          )}
        </div>
      </form>
    </section>
  );
}

function MessageBubble({
  m,
  currentUserId,
  onReply,
}: {
  m: MessageItem;
  currentUserId: string;
  onReply: (message: MessageItem) => void;
}) {
  const mine = m.author_id === currentUserId;
  return (
    <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
      <div className="flex max-w-[82%] flex-col gap-1">
        <div
          className={cn(
            "rounded-[14px] px-3.5 py-2.5",
            m.is_internal
              ? "border border-dashed border-red bg-wash text-ink"
              : mine
                ? "bg-red text-white"
                : "bg-sunk text-ink",
          )}
        >
          {m.is_internal && (
            <span className="mb-1 inline-block rounded-pill bg-red px-1.5 py-0.5 text-[9px] leading-none font-black tracking-[0.1em] text-white">
              INTERNAL
            </span>
          )}
          <div
            className="text-[13.5px] leading-[1.5] font-medium [&_p]:m-0 [&_p+p]:mt-1.5 [&_ul]:my-1 [&_ol]:my-1 [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_a]:underline [&_strong]:font-bold"
            // Server-escaped + DOMPurified in postMessage before storage; safe.
            dangerouslySetInnerHTML={{ __html: m.body_html }}
          />
          <span
            className={cn(
              "mt-1 block text-[10.5px] leading-none font-medium",
              m.is_internal ? "text-mute" : mine ? "text-white/80" : "text-mute",
            )}
          >
            {new Date(m.created_at).toLocaleString("en-GB", {
              day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
            })}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onReply(m)}
          className={cn(
            "cursor-pointer self-start text-[11px] leading-none font-bold text-mute hover:text-redink",
            mine && "self-end",
          )}
        >
          Reply
        </button>
      </div>
    </div>
  );
}

/** Short text preview of HTML message body for the "Replying to …" indicator. */
function snippet(html: string): string {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return text.length > 60 ? text.slice(0, 57) + "…" : text || "message";
}
