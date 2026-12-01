"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { postMessage } from "@/app/portal/(app)/requests/[id]/actions";
import { createClient } from "@/lib/supabase/client";
import { MessageComposer } from "./MessageComposer";
import { cn } from "@/lib/cn";

export interface MessageItem {
  id: string;
  body_html: string;
  author_id: string;
  created_at: string;
  is_internal: boolean;
  parent_id: string | null;
  /** True only for a client-side optimistic message still in flight. */
  pending?: boolean;
}

/**
 * Threaded conversation on a request. Newest at the bottom. One level of
 * nesting: a reply to a reply flattens to the top of its sub-thread (the
 * server action enforces this so the UI can trust parent_id to be top-level
 * or null).
 *
 * Snappy + live:
 *   - Optimistic send — your message appears instantly (faded "sending") the
 *     moment you post, before the round-trip resolves; the composer clears
 *     immediately. On success the authoritative server copy replaces it; on
 *     failure it's removed and your draft is restored with the error.
 *   - Realtime — the OTHER party's replies arrive live via a Supabase channel
 *     scoped to this request (RLS still hides internal notes from non-admins).
 *     Own messages are reconciled through the optimistic path + refresh, so the
 *     realtime handler ignores them to avoid duplicates.
 *
 * Alignment rule:
 *   - Author === viewer → right side, red fill.
 *   - Internal note → left side, amber accent, "INTERNAL" badge. Only visible
 *     to admins; RLS hides the row from regular users at the DB layer.
 *   - Everyone else → left side, muted fill.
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

  // Authoritative server list + realtime-appended rows. Re-seeded whenever the
  // server component re-renders (router.refresh after a post, or navigation).
  const [serverMessages, setServerMessages] = useState<MessageItem[]>(initial);
  // Client-side optimistic messages still in flight (not yet in the server list).
  const [pending, setPending] = useState<MessageItem[]>([]);

  // Adjust-state-during-render (React's recommended alternative to an effect for
  // "reset when a prop changes"): when the server re-renders with a fresh
  // `initial` it's authoritative, so adopt it and drop optimistic temps (the
  // real rows are now present). `initial` only changes reference on a server
  // refresh, never on a client-only re-render, so realtime appends are safe.
  const [seenInitial, setSeenInitial] = useState(initial);
  if (initial !== seenInitial) {
    setSeenInitial(initial);
    setServerMessages(initial);
    setPending([]);
  }

  // Realtime: append the other party's new messages live. Own messages are
  // handled by the optimistic path + refresh, so skip them here to avoid dupes.
  // RLS is enforced on the subscription, so a non-admin never receives an
  // internal note. No-ops cleanly if the `messages` table isn't in the realtime
  // publication yet.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`messages:${requestId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `request_id=eq.${requestId}` },
        (payload) => {
          const row = payload.new as MessageItem;
          if (row.author_id === currentUserId) return;
          setServerMessages((prev) => (prev.some((m) => m.id === row.id) ? prev : [...prev, row]));
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [requestId, currentUserId]);

  const handleComposerChange = useCallback((html: string, nowEmpty: boolean) => {
    bodyRef.current = html;
    setIsEmpty(nowEmpty);
  }, []);

  const startReply = useCallback((message: MessageItem) => {
    setReplyTo(message);
    setIsInternal(false);
  }, []);

  // Merge server + optimistic, dedupe by id, preserve chronological order.
  const all = useMemo(() => {
    const byId = new Map<string, MessageItem>();
    for (const m of [...serverMessages, ...pending]) byId.set(m.id, m);
    return [...byId.values()].sort((a, b) => a.created_at.localeCompare(b.created_at));
  }, [serverMessages, pending]);

  // Group messages into parent → children. A reply whose parent isn't present
  // (e.g. an internal parent filtered by RLS) is promoted to top-level so it
  // still renders.
  const grouped = useMemo(() => {
    const present = new Set(all.map((m) => m.id));
    const topLevel: MessageItem[] = [];
    const childrenByParent = new Map<string, MessageItem[]>();
    for (const m of all) {
      if (!m.parent_id || !present.has(m.parent_id)) {
        topLevel.push(m);
      } else {
        const list = childrenByParent.get(m.parent_id) ?? [];
        list.push(m);
        childrenByParent.set(m.parent_id, list);
      }
    }
    return topLevel.map((p) => ({ parent: p, children: childrenByParent.get(p.id) ?? [] }));
  }, [all]);

  const submit = useCallback(() => {
    if (isPending) return;
    setError(null);
    const html = bodyRef.current.trim();
    if (!html) return;

    // Capture the draft + flags so a failure can restore them.
    const draftHtml = html;
    const draftInternal = isAdmin && isInternal;
    const draftReplyTo = replyTo;

    // Optimistic message — appears instantly, faded, before the server responds.
    const temp: MessageItem = {
      id: `temp-${crypto.randomUUID()}`,
      body_html: draftHtml,
      author_id: currentUserId,
      created_at: new Date().toISOString(),
      is_internal: draftInternal,
      parent_id: draftReplyTo?.id ?? null,
      pending: true,
    };
    setPending((prev) => [...prev, temp]);

    // Clear the composer immediately so it feels instant.
    bodyRef.current = "";
    setIsEmpty(true);
    setResetKey((k) => k + 1);
    setIsInternal(false);
    setReplyTo(null);

    startTransition(async () => {
      const fd = new FormData();
      fd.set("requestId", requestId);
      fd.set("body", draftHtml);
      if (draftInternal) fd.set("isInternal", "true");
      if (draftReplyTo) fd.set("parentId", draftReplyTo.id);
      const r = await postMessage(fd);
      if (!r.ok) {
        // Roll back the optimistic message and restore the draft.
        setPending((prev) => prev.filter((m) => m.id !== temp.id));
        setError(r.error.message);
        bodyRef.current = draftHtml;
        setIsEmpty(false);
        setResetKey((k) => k + 1);
        setIsInternal(draftInternal);
        setReplyTo(draftReplyTo);
        return;
      }
      // Success: pull the authoritative list. The initial-change effect adopts
      // it and clears the optimistic temp in the same update (no flicker).
      router.refresh();
    });
  }, [requestId, isAdmin, isInternal, replyTo, router, isPending, currentUserId]);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    submit();
  }

  return (
    <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-5">
      <header className="flex items-baseline justify-between gap-3">
        <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute">THREAD</span>
        <span className="text-[11px] font-medium text-mute">{all.length} message{all.length === 1 ? "" : "s"}</span>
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
      <div className={cn("flex max-w-[82%] flex-col gap-1", m.pending && "opacity-60")}>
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
            // Server-sanitized (sanitize-html, strict allowlist) in postMessage
            // before storage — see src/lib/sanitize.ts. An optimistic message
            // shows the author's own just-typed HTML, which the server then
            // sanitizes authoritatively on the refresh.
            dangerouslySetInnerHTML={{ __html: m.body_html }}
          />
          <span
            className={cn(
              "mt-1 block text-[10.5px] leading-none font-medium",
              m.is_internal ? "text-mute" : mine ? "text-white/80" : "text-mute",
            )}
          >
            {m.pending
              ? "Sending…"
              : new Date(m.created_at).toLocaleString("en-GB", {
                  day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                })}
          </span>
        </div>
        {!m.pending && (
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
        )}
      </div>
    </div>
  );
}

/** Short text preview of HTML message body for the "Replying to …" indicator. */
function snippet(html: string): string {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return text.length > 60 ? text.slice(0, 57) + "…" : text || "message";
}
