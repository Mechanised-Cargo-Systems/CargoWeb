"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BellIcon } from "@/components/icons";
import { createClient } from "@/lib/supabase/client";
import { markNotificationRead, markAllNotificationsRead } from "@/app/portal/(app)/notifications/actions";
import { cn } from "@/lib/cn";

export interface NotificationItem {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  request_id: string | null;
  read_at: string | null;
  created_at: string;
}

/**
 * Real notifications panel — reads server-fetched initial state, then
 * subscribes to Supabase Realtime for live inserts on the viewer's user_id.
 *
 * Why this component is intentionally a bit chunky: we want new-message
 * notifications to arrive without a page refresh (the whole point of a
 * notification bell). That means a WebSocket channel per user, filtered
 * server-side by user_id so no cross-user data ever reaches the client.
 */
export function NotificationBell({
  initial,
  currentUserId,
}: {
  initial: NotificationItem[];
  currentUserId: string;
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>(initial);
  const rootRef = useRef<HTMLDivElement>(null);
  const unread = items.filter((n) => !n.read_at).length;

  // Outside-click + Esc to close.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Supabase Realtime subscription — one channel per mount, scoped to this
  // user. Postgres-changes filter runs server-side, so the client never
  // sees anyone else's notifications even if the subscription code is wrong.
  useEffect(() => {
    if (!currentUserId) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`notifications:${currentUserId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${currentUserId}` },
        (payload) => {
          const row = payload.new as NotificationItem;
          setItems((prev) => {
            // Prepend, dedupe by id, cap at 50 so the dropdown stays sane.
            const next = [row, ...prev.filter((p) => p.id !== row.id)];
            return next.slice(0, 50);
          });
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [currentUserId]);

  const handleItemClick = useCallback(async (item: NotificationItem) => {
    if (item.read_at) return;
    setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, read_at: new Date().toISOString() } : n)));
    const fd = new FormData();
    fd.set("id", item.id);
    await markNotificationRead(fd);
  }, []);

  const handleMarkAll = useCallback(async () => {
    setItems((prev) => prev.map((n) => (n.read_at ? n : { ...n, read_at: new Date().toISOString() })));
    await markAllNotificationsRead();
  }, []);

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex size-9 items-center justify-center rounded-pill border border-line bg-navbg text-ink backdrop-blur transition-transform duration-200 hover:-translate-y-0.5 hover:text-redink"
      >
        <BellIcon size={16} />
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 min-w-4 rounded-pill bg-red px-1 py-0 text-[9px] font-black text-white ring-2 ring-navbg"
          >
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 bottom-[calc(100%+10px)] z-60 w-[min(360px,calc(100vw-32px))] overflow-hidden rounded-card border border-line bg-surface shadow-[0_30px_60px_-30px_rgba(0,0,0,0.4)]"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="text-[13px] leading-none font-extrabold">Notifications</span>
            <div className="flex items-center gap-2">
              {unread > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAll}
                  className="cursor-pointer text-[11.5px] leading-none font-bold text-redink hover:underline"
                >
                  Mark all read
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="cursor-pointer text-[12px] leading-none font-semibold text-mute hover:text-redink"
              >
                Close
              </button>
            </div>
          </div>
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-8 text-center">
              <span className="inline-flex size-10 items-center justify-center rounded-pill bg-sunk text-mute">
                <BellIcon size={18} />
              </span>
              <p className="text-[13.5px] leading-[1.4] font-semibold">You&apos;re all caught up.</p>
              <p className="max-w-[240px] text-[12px] leading-[1.4] font-normal text-mute">
                Status changes and new messages on your requests will appear here.
              </p>
            </div>
          ) : (
            <ul className="max-h-[400px] overflow-y-auto">
              {items.map((n) => {
                const Row = (
                  <div
                    className={cn(
                      "flex items-start gap-2.5 border-t border-line px-4 py-3 first:border-none",
                      !n.read_at && "bg-wash/40",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-1.5 size-2 flex-none rounded-pill",
                        n.read_at ? "bg-mute" : "bg-red",
                      )}
                    />
                    <div className="flex min-w-0 flex-col">
                      <span className={cn("text-[12.5px] leading-tight font-bold", n.read_at ? "text-mute" : "text-ink")}>
                        {n.title}
                      </span>
                      {n.body && (
                        <span className="mt-0.5 text-[11.5px] leading-[1.4] font-normal text-mute">{n.body}</span>
                      )}
                      <span className="mt-1 text-[10.5px] font-medium text-mute">{relative(n.created_at)}</span>
                    </div>
                  </div>
                );
                return (
                  <li key={n.id} onClick={() => handleItemClick(n)}>
                    {n.request_id ? (
                      <Link
                        href={`/portal/requests/${n.request_id}`}
                        onClick={() => setOpen(false)}
                        className="block cursor-pointer no-underline"
                      >
                        {Row}
                      </Link>
                    ) : (
                      <div className="cursor-pointer">{Row}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function relative(iso: string): string {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.floor(hours / 24)} d ago`;
}
