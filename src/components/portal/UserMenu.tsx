"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { UserIcon, LogOutIcon, SettingsIcon } from "@/components/icons";
import { signOut } from "@/app/portal/actions";
import { OPEN_CONSENT_EVENT } from "@/lib/consent";

/**
 * Avatar button + dropdown. Signed-out state is handled by middleware so
 * this component always renders inside an authenticated context, but we
 * still take `email` as a prop (not from a hook) so SSR can render the
 * initial without a flash.
 */
export function UserMenu({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const initial = (email[0] ?? "?").toUpperCase();

  // Close on outside click / Escape — standard menu etiquette.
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

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        aria-label={`Account menu for ${email}`}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-9 items-center justify-center rounded-pill border border-line bg-red text-[13px] leading-none font-black text-white transition-transform duration-200 hover:-translate-y-0.5"
      >
        {initial}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 bottom-[calc(100%+10px)] z-60 w-[min(260px,calc(100vw-32px))] overflow-hidden rounded-card border border-line bg-surface shadow-[0_30px_60px_-30px_rgba(0,0,0,0.4)]"
        >
          <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
            <span className="inline-flex size-8 flex-none items-center justify-center rounded-pill bg-red text-[12px] font-black text-white">
              {initial}
            </span>
            <div className="min-w-0 flex-1">
              <span className="block text-[11px] leading-none font-bold tracking-[0.08em] text-mute">SIGNED IN AS</span>
              <span className="mt-1 block truncate text-[13px] leading-tight font-bold text-ink">{email}</span>
            </div>
          </div>
          <Link
            href="/portal/settings"
            onClick={() => setOpen(false)}
            role="menuitem"
            className="flex cursor-pointer items-center gap-3 px-4 py-3 text-[13.5px] leading-none font-semibold text-ink no-underline hover:bg-sunk"
          >
            <SettingsIcon size={16} /> Settings
          </Link>
          {/*
           * Cookie preferences — mounted here so portal users can withdraw
           * consent without navigating back to the public footer (review
           * finding F3; GDPR Art. 7(3) / TZ-PDPA-07). Dispatches the same
           * event the footer link uses; ConsentShell (mounted at the root
           * layout) listens from any route.
           */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              document.dispatchEvent(new CustomEvent(OPEN_CONSENT_EVENT));
            }}
            className="flex w-full cursor-pointer items-center gap-3 border-t border-line px-4 py-3 text-left text-[13.5px] leading-none font-semibold text-ink hover:bg-sunk"
          >
            <SettingsIcon size={16} /> Cookie preferences
          </button>
          <Link
            href="/"
            onClick={() => setOpen(false)}
            role="menuitem"
            className="flex cursor-pointer items-center gap-3 border-t border-line px-4 py-3 text-[13.5px] leading-none font-semibold text-ink no-underline hover:bg-sunk"
          >
            <UserIcon size={16} /> Back to main site
          </Link>
          <form action={signOut}>
            <button
              type="submit"
              role="menuitem"
              className="flex w-full cursor-pointer items-center gap-3 border-t border-line px-4 py-3 text-[13.5px] leading-none font-semibold text-redink hover:bg-wash"
            >
              <LogOutIcon size={16} /> Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
