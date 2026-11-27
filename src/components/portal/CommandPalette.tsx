"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { CommandIcon, SearchIcon, LogOutIcon, CloseIcon } from "@/components/icons";
import { portalNavItems } from "./nav-config";
import { signOut } from "@/app/portal/actions";
import { cn } from "@/lib/cn";

/**
 * Global ⌘K palette. The portal's primary navigation shortcut — jump to any
 * page, trigger a quick action, run sign-out, without touching the mouse.
 *
 * Chunk 3 scope: nav items + sign-out. Chunk 7+ add dynamic entries: recent
 * requests, matching documents, HS code lookups. Each added command only
 * needs an entry here — the shell is generic.
 *
 * Trigger: ⌘K / Ctrl+K anywhere in the portal, or clicking the pill-nav
 * trigger button.
 */
export function CommandPalette({ triggerClassName }: { triggerClassName?: string }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Only ⌘/Ctrl + K — avoid single-key triggers that fire inside inputs.
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const run = (action: () => void | Promise<void>) => {
    setOpen(false);
    void action();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open command palette"
        className={cn(
          // Mobile: square icon-only tile matching the bell + avatar beside it.
          // Desktop: expands to show the "Jump to…" label and ⌘K hint.
          "inline-flex size-9 items-center justify-center gap-2 rounded-pill text-ink transition-transform duration-200 hover:-translate-y-0.5 hover:text-redink sm:size-auto sm:px-3 sm:py-2 sm:text-[12.5px] sm:leading-none sm:font-bold",
          triggerClassName,
        )}
      >
        <SearchIcon size={16} />
        <span className="hidden sm:inline">Jump to…</span>
        <kbd className="hidden rounded-[6px] border border-line bg-sunk px-1.5 py-0.5 font-mono text-[10px] leading-none font-semibold text-mute sm:inline">
          ⌘K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center bg-ink/60 px-4 pt-[14vh] backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-label="Command palette"
            className="w-full max-w-[560px] overflow-hidden rounded-card border border-line bg-surface shadow-[0_40px_80px_-30px_rgba(0,0,0,0.5)]"
            onClick={(e) => e.stopPropagation()}
          >
            <Command className="flex flex-col">
              <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                <CommandIcon size={18} />
                <Command.Input
                  autoFocus
                  placeholder="Jump to a page, run an action…"
                  className="flex-1 bg-transparent text-[15px] font-medium text-ink placeholder:text-mute focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setOpen(false)}
                  className="inline-flex size-7 items-center justify-center rounded-pill text-mute hover:bg-sunk hover:text-ink"
                >
                  <CloseIcon size={14} />
                </button>
              </div>
              <Command.List className="max-h-[360px] overflow-y-auto p-2">
                <Command.Empty className="px-4 py-6 text-center text-[13px] leading-[1.4] font-normal text-mute">
                  No matches. Try a different word, or press Esc.
                </Command.Empty>
                <Command.Group
                  heading="Go to"
                  className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:leading-none [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:tracking-[0.12em] [&_[cmdk-group-heading]]:text-mute"
                >
                  {portalNavItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Command.Item
                        key={item.id}
                        value={`${item.label} ${item.hint}`}
                        onSelect={() => run(() => router.push(item.href))}
                        className="flex cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2.5 text-[13.5px] leading-tight font-semibold text-ink data-[selected=true]:bg-wash data-[selected=true]:text-redink"
                      >
                        <Icon size={16} />
                        <span className="flex-1">{item.label}</span>
                        <span className="hidden text-[11.5px] leading-none font-normal text-mute sm:inline">
                          {item.hint}
                        </span>
                      </Command.Item>
                    );
                  })}
                </Command.Group>
                <Command.Group
                  heading="Account"
                  className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:leading-none [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:tracking-[0.12em] [&_[cmdk-group-heading]]:text-mute"
                >
                  <Command.Item
                    value="sign out log out"
                    onSelect={() => run(signOut)}
                    className="flex cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2.5 text-[13.5px] leading-tight font-semibold text-redink data-[selected=true]:bg-wash"
                  >
                    <LogOutIcon size={16} /> Sign out
                  </Command.Item>
                </Command.Group>
              </Command.List>
            </Command>
          </div>
        </div>
      )}
    </>
  );
}
