"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { primaryNavItems, quoteNavItem, moreNavItems, bookCallUrl } from "@/content/site";
import {
  HomeIcon,
  SolutionsIcon,
  TrackingIcon,
  FileIcon,
  GridIcon,
  CompanyIcon,
  BookIcon,
  GlobeIcon,
  MailIcon,
  UserIcon,
  type IconProps,
} from "../icons";

const ICONS: Record<string, (props: IconProps) => React.ReactElement> = {
  home: HomeIcon,
  solutions: SolutionsIcon,
  tracking: TrackingIcon,
  quote: FileIcon,
  company: CompanyIcon,
  resources: BookIcon,
  network: GlobeIcon,
  contact: MailIcon,
  portal: UserIcon,
};

const MORE_IDS = new Set(moreNavItems.map((item) => item.id));

// Scroll hysteresis: collapse past COLLAPSE_AT, only re-expand once back above EXPAND_AT.
// A single threshold makes the pill flicker when scroll position hovers around it.
const COLLAPSE_AT = 96;
const EXPAND_AT = 64;
// Small grace period before collapsing after the pointer leaves, so grazing the edge doesn't flicker.
const LEAVE_DELAY_MS = 200;

// Pill items. Collapsed = a 44px square (13px padding + 18px icon + 13px padding). The label animates its
// own max-width + margin, so the item's width is always natural (auto) and animates smoothly.
// One calm ease-out curve everywhere; no overshoot, so neighbours never jiggle.
const PILL_ITEM =
  "group/item relative z-1 flex h-11 flex-none cursor-pointer items-center overflow-hidden rounded-[15px] px-[13px] whitespace-nowrap text-mute no-underline transition-colors duration-200 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red data-[active=true]:text-redink data-[active=true]:hover:text-redink motion-reduce:transition-none";
const PILL_LABEL =
  "ml-2.5 max-w-[96px] overflow-hidden text-[13px] leading-none font-bold opacity-100 transition-[max-width,margin,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[collapsed=true]/item:ml-0 group-data-[collapsed=true]/item:max-w-0 group-data-[collapsed=true]/item:opacity-0 motion-reduce:transition-none";
const CTA =
  "group/cta relative z-1 flex h-11 flex-none items-center overflow-hidden rounded-[15px] bg-red px-[13px] whitespace-nowrap text-white no-underline transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red motion-reduce:transition-none";
const CTA_LABEL =
  "ml-2.5 max-w-[96px] overflow-hidden text-[13px] leading-none font-bold opacity-100 transition-[max-width,margin,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[collapsed=true]/cta:ml-0 group-data-[collapsed=true]/cta:max-w-0 group-data-[collapsed=true]/cta:opacity-0 motion-reduce:transition-none";

// "More" menu rows (shared by the desktop dropdown and the mobile sheet).
const MENU_ITEM =
  "group/menuItem flex items-center gap-3 rounded-[20px] p-3 text-ink no-underline transition-colors duration-200 hover:bg-sunk focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red data-[current=true]:bg-wash2 motion-reduce:transition-none";
const MENU_ICON =
  "flex size-[38px] flex-none items-center justify-center rounded-[13px] bg-sunk text-ink group-data-[current=true]/menuItem:bg-red group-data-[current=true]/menuItem:text-white";
const MENU_BOOK_CALL =
  "col-span-2 flex items-center justify-between rounded-[20px] bg-red px-4 py-3 text-sm leading-none font-bold text-white no-underline transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red motion-reduce:transition-none";

// Mobile bottom-bar items: icon-only, the active one grows a label and the highlight wash.
const BAR_ITEM =
  "flex h-11 cursor-pointer items-center gap-2 rounded-[15px] px-3 text-mute no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red data-[active=true]:bg-wash2 data-[active=true]:px-4 data-[active=true]:text-redink";

// Marks every part of the More UI (trigger + menu) so the outside-click handler can tell
// "clicked inside More" from "clicked elsewhere" without refs (there are two navs in the DOM).
const MORE_SURFACE = { "data-more-surface": "" } as const;

function matchesPath(pathname: string, href: string) {
  if (!href) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * itemId  – the real nav item for this route (used to highlight a row inside the More menu)
 * groupId – which top-level pill item lights up ("more" for anything inside the More menu)
 * Both are null when no nav item matches (e.g. a 404), instead of wrongly highlighting Home.
 */
function useActive(): { itemId: string | null; groupId: string | null } {
  const pathname = usePathname() ?? "/";
  const all = [...primaryNavItems, quoteNavItem, ...moreNavItems];
  // Longest matching href wins, so /solutions/x never loses to a shorter prefix.
  const match = all
    .filter((item) => matchesPath(pathname, item.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
  if (!match) return { itemId: null, groupId: null };
  return { itemId: match.id, groupId: MORE_IDS.has(match.id) ? "more" : match.id };
}

function MoreMenu({
  id,
  className,
  activeItemId,
  onNavigate,
}: {
  id: string;
  className: string;
  activeItemId: string | null;
  onNavigate: () => void;
}) {
  return (
    <div id={id} className={className} {...MORE_SURFACE}>
      {moreNavItems.map((item) => {
        const ItemIcon = ICONS[item.icon];
        return (
          <Link
            key={item.id}
            href={item.href}
            className={MENU_ITEM}
            data-current={item.id === activeItemId}
            aria-current={item.id === activeItemId ? "page" : undefined}
            onClick={onNavigate}
          >
            <span className={MENU_ICON}>
              <ItemIcon size={18} />
            </span>
            <span className="flex min-w-0 flex-col gap-px">
              <span className="text-sm leading-tight font-bold">{item.label}</span>
              <span className="text-[11.5px] leading-[1.3] font-normal text-mute">{item.sublabel}</span>
            </span>
          </Link>
        );
      })}
      <a href={bookCallUrl} target="_blank" rel="noopener noreferrer" className={MENU_BOOK_CALL} onClick={onNavigate}>
        <span>Book a call</span>
        <span aria-hidden="true">↗</span>
      </a>
    </div>
  );
}

export function Nav() {
  const pathname = usePathname();
  const { itemId: activeItemId, groupId: activeId } = useActive();
  const [scrolled, setScrolled] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Record<string, HTMLElement | null>>({});
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const leaveTimer = useRef<number | null>(null);
  const indicatorReady = useRef(false);

  const expanded = !scrolled || hovered || focused || menuOpen;
  const closeMenu = () => setMenuOpen(false);

  // Close the menu whenever the route changes.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMenuOpen(false);
  }, [pathname]);

  // Scroll: one rAF-throttled handler. Progress is written straight to the DOM (no React state),
  // so scrolling no longer re-renders the whole nav on every event.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setScrolled((prev) => (prev ? y > EXPAND_AT : y > COLLAPSE_AT));
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${p})`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pathname]);

  useEffect(
    () => () => {
      if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
    },
    [],
  );

  // Menu dismissal. The menu and its triggers all carry data-more-surface, so a pointerdown on
  // any of them is "inside". (The old version compared against a single ref that both navs
  // fought over, which closed the menu on pointerdown, before the click could ever land.)
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuOpen(false);
      // Hand focus back to whichever trigger is actually visible.
      const triggers = document.querySelectorAll<HTMLElement>("[data-more-trigger]");
      for (const t of triggers) {
        if (t.offsetParent !== null) {
          t.focus();
          break;
        }
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest("[data-more-surface]")) return;
      setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menuOpen]);

  // Sliding highlight. Positioned imperatively and kept in sync by a ResizeObserver, so it follows
  // the items while they expand/collapse. It only animates (slides) on a route change; when the
  // layout itself is moving it tracks with no transition, so it never lags behind the items.
  useLayoutEffect(() => {
    const list = listRef.current;
    const indicator = indicatorRef.current;
    if (!list || !indicator) return;

    const place = (animate: boolean) => {
      const el = activeId ? itemRefs.current[activeId] : null;
      indicator.style.transition = animate ? "" : "none";
      if (!el) {
        indicator.style.opacity = "0";
        return;
      }
      indicator.style.opacity = "1";
      indicator.style.width = `${el.offsetWidth}px`;
      indicator.style.transform = `translateX(${el.offsetLeft}px)`;
    };

    place(indicatorReady.current);
    indicatorReady.current = true;

    let first = true;
    const ro = new ResizeObserver(() => {
      if (first) {
        first = false; // observe() fires once immediately; ignore it so the route slide isn't cancelled
        return;
      }
      place(false);
    });
    ro.observe(list);
    for (const el of Object.values(itemRefs.current)) if (el) ro.observe(el);
    return () => ro.disconnect();
  }, [activeId]);

  // Hover/focus only apply to real pointers. Touch "hover" sticks after a tap and would leave the pill stuck open.
  const onPillEnter = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
    setHovered(true);
  };
  const onPillLeave = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
    leaveTimer.current = window.setTimeout(() => setHovered(false), LEAVE_DELAY_MS);
  };
  // Keyboard users tabbing through icon-only items get the labels back. (:focus-visible, so a mouse click doesn't pin it open.)
  const onPillFocus = (e: React.FocusEvent) => {
    if (e.target.matches(":focus-visible")) setFocused(true);
  };
  const onPillBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
  };

  return (
    <>
      {/* Desktop / tablet: floating top pill */}
      <nav
        className="pointer-events-none fixed inset-x-0 top-[18px] z-50 flex flex-col items-center gap-2 max-sm:hidden"
        aria-label="Primary"
      >
        <div
          className="pointer-events-auto relative flex items-center gap-1 rounded-[22px] border border-line bg-navbg p-1.5 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.35)] backdrop-blur-[14px]"
          onPointerEnter={onPillEnter}
          onPointerLeave={onPillLeave}
          onFocus={onPillFocus}
          onBlur={onPillBlur}
        >
          <Logo size={44} />
          <div className="relative flex items-center gap-1" ref={listRef}>
            <span
              ref={indicatorRef}
              className="absolute top-0 left-0 z-0 h-11 w-0 rounded-[15px] bg-wash2 opacity-0 transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              aria-hidden="true"
            />
            {primaryNavItems.map((item) => {
              const active = item.id === activeId;
              const ItemIcon = ICONS[item.icon];
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  ref={(el) => {
                    itemRefs.current[item.id] = el;
                  }}
                  className={PILL_ITEM}
                  data-active={active}
                  data-collapsed={!expanded && !active}
                  aria-current={active ? "page" : undefined}
                >
                  <ItemIcon size={18} />
                  <span className={PILL_LABEL}>{item.label}</span>
                </Link>
              );
            })}
            <button
              type="button"
              ref={(el) => {
                itemRefs.current.more = el;
              }}
              className={PILL_ITEM}
              data-active={activeId === "more"}
              data-collapsed={!expanded && activeId !== "more"}
              data-more-trigger=""
              {...MORE_SURFACE}
              aria-haspopup="true"
              aria-expanded={menuOpen}
              aria-controls="more-menu-desktop"
              onClick={() => setMenuOpen((v) => !v)}
            >
              <GridIcon size={18} />
              <span className={PILL_LABEL}>More</span>
            </button>
            <Link
              href={quoteNavItem.href}
              className={CTA}
              data-collapsed={!expanded}
              aria-current={activeId === "quote" ? "page" : undefined}
            >
              <FileIcon size={18} />
              <span className={CTA_LABEL}>Quote</span>
            </Link>
          </div>
          <ThemeToggle />
          {/* Scroll progress: a full-width track, scaled via transform (no layout, no measuring). */}
          <span className="pointer-events-none absolute inset-x-4 bottom-0.5 h-0.5 overflow-hidden rounded-xs" aria-hidden="true">
            <span ref={progressRef} className="block h-full origin-left bg-red will-change-transform" style={{ transform: "scaleX(0)" }} />
          </span>
        </div>

        {menuOpen && (
          <MoreMenu
            id="more-menu-desktop"
            activeItemId={activeItemId}
            onNavigate={closeMenu}
            className="pointer-events-auto box-border grid w-[440px] max-w-[92vw] animate-[mcsIn_0.3s_backwards] grid-cols-2 gap-1.5 rounded-[28px] border border-line bg-navbg p-2 shadow-[0_24px_50px_-16px_rgba(0,0,0,0.45)] backdrop-blur-[16px]"
          />
        )}
      </nav>

      {/* Mobile: floating bottom bar (clears the iOS home indicator) */}
      <nav
        className="pointer-events-none fixed inset-x-0 bottom-[max(18px,env(safe-area-inset-bottom))] z-50 hidden justify-center max-sm:flex"
        aria-label="Primary"
      >
        <div className="pointer-events-auto flex gap-1 rounded-[22px] border border-line bg-navbg p-1.5 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.4)] backdrop-blur-[14px]">
          {primaryNavItems.map((item) => {
            const ItemIcon = ICONS[item.icon];
            const active = item.id === activeId;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={BAR_ITEM}
                data-active={active}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
              >
                <ItemIcon size={20} />
                {active && <span className="text-[13px] leading-none font-bold">{item.label}</span>}
              </Link>
            );
          })}
          <Link
            href={quoteNavItem.href}
            className="flex size-11 flex-none items-center justify-center rounded-[15px] bg-red text-white no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red"
            aria-label={quoteNavItem.label}
            aria-current={activeId === "quote" ? "page" : undefined}
          >
            <FileIcon size={20} />
          </Link>
          <button
            type="button"
            className={BAR_ITEM}
            data-active={activeId === "more"}
            data-more-trigger=""
            {...MORE_SURFACE}
            aria-label="More"
            aria-haspopup="true"
            aria-expanded={menuOpen}
            aria-controls="more-menu-mobile"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <GridIcon size={20} />
            {activeId === "more" && <span className="text-[13px] leading-none font-bold">More</span>}
          </button>
        </div>

        {menuOpen && (
          <MoreMenu
            id="more-menu-mobile"
            activeItemId={activeItemId}
            onNavigate={closeMenu}
            className="pointer-events-auto absolute bottom-[calc(100%_+_8px)] left-1/2 box-border flex max-h-[70dvh] w-[min(92vw,360px)] -translate-x-1/2 animate-[mcsIn_0.3s_backwards] flex-col gap-1 overflow-y-auto rounded-3xl border border-line bg-navbg p-2 shadow-[0_24px_50px_-16px_rgba(0,0,0,0.45)] backdrop-blur-[16px]"
          />
        )}
      </nav>
    </>
  );
}