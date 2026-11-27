"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { portalNavItems } from "./nav-config";

/**
 * Bottom-centered floating pill nav. The portal's defining chrome element,
 * mirroring the public site's top-centered pill but anchored to the bottom
 * so the authenticated workspace reads as a product, not a document.
 *
 * Behaviour mirrors the public Nav where it makes sense:
 *   - A sliding red "active" indicator tracks the current route with a spring.
 *   - On a route change it animates between the two tabs.
 *   - On mobile, labels hide; icons stay. Safe-area inset reserves room for
 *     the iOS home bar so the pill isn't swallowed by system UI.
 *   - Links use next/link for client-side transitions — zero full reloads.
 */
export function PortalPillNav({ children }: { children?: React.ReactNode }) {
  const pathname = usePathname();
  const itemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const indicatorReady = useRef(false);
  const [mounted, setMounted] = useState(false);

  const activeId = portalNavItems.find((item) => pathname?.startsWith(item.href))?.id ?? null;

  // Move the red pill behind the active item. useLayoutEffect so the move
  // runs before paint and nothing ever flashes at the origin.
  useLayoutEffect(() => {
    // Mount flag flips the pill from invisible → animated-in; safe to set
    // from the effect because the DOM measurements below are done first.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    const indicator = indicatorRef.current;
    const activeEl = activeId ? itemRefs.current[activeId] : null;
    if (!indicator) return;
    if (!activeEl) {
      indicator.style.opacity = "0";
      return;
    }
    const parentRect = indicator.parentElement?.getBoundingClientRect();
    const rect = activeEl.getBoundingClientRect();
    if (!parentRect) return;
    indicator.style.width = `${rect.width}px`;
    indicator.style.transform = `translateX(${rect.left - parentRect.left}px)`;
    indicator.style.opacity = "1";
    // First paint: snap into place without a transition so nothing slides in
    // from the corner on mount; subsequent moves animate normally.
    if (!indicatorReady.current) {
      indicator.style.transition = "none";
      requestAnimationFrame(() => {
        if (indicator) indicator.style.transition = "";
      });
      indicatorReady.current = true;
    }
  }, [activeId, pathname]);

  return (
    <nav
      aria-label="Portal"
      className={cn(
        // Floats centered at the bottom; inset-x-0 with mx-auto keeps it
        // centered without bumping against the viewport edges.
        "pointer-events-none fixed inset-x-0 bottom-0 z-50 flex items-end justify-center gap-2.5 px-4 pb-[calc(env(safe-area-inset-bottom)+14px)] sm:pb-6",
      )}
    >
      <div
        className={cn(
          "pointer-events-auto relative flex items-center gap-0.5 rounded-pill border border-line bg-navbg p-1.5 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.35)] backdrop-blur-xl transition-opacity duration-300",
          mounted ? "opacity-100" : "opacity-0",
        )}
      >
        {/* Sliding red indicator sits behind the items. */}
        <span
          ref={indicatorRef}
          aria-hidden="true"
          className="absolute top-1.5 bottom-1.5 left-0 -z-0 rounded-pill bg-red opacity-0 transition-[transform,width] duration-400 ease-spring will-change-transform"
        />
        {portalNavItems.map((item) => {
          const Icon = item.icon;
          const active = item.id === activeId;
          return (
            <Link
              key={item.id}
              href={item.href}
              ref={(el) => {
                itemRefs.current[item.id] = el;
              }}
              aria-current={active ? "page" : undefined}
              className={cn(
                // Relative lifts the content above the absolute indicator.
                "relative z-1 inline-flex items-center gap-2 rounded-pill px-2.5 py-2.5 text-[13px] leading-none font-bold whitespace-nowrap no-underline transition-colors duration-200 sm:px-3.5",
                active ? "text-white" : "text-ink hover:text-redink",
              )}
            >
              {/* Icon bumps to 18px on narrow screens so it has real presence
                  when the label is hidden; stays 16px once labels return. */}
              <Icon size={18} className="sm:size-4" />
              <span className="hidden sm:inline">{item.label}</span>
            </Link>
          );
        })}
      </div>
      {children}
    </nav>
  );
}
