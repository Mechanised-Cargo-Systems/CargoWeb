import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

/**
 * Generic widget frame. Every dashboard widget composes this so they share
 * the same silhouette (header rail, body, timestamp footer) and the same
 * four states (success, loading-skeleton, error, empty).
 *
 * Composition pattern:
 *   <Widget heading="..." timestamp={...}>
 *     <WidgetBody>...</WidgetBody>
 *   </Widget>
 *
 * For Suspense boundaries, use `<WidgetSkeleton heading="..." />` as the
 * fallback and `<WidgetError heading="..." />` inside your error boundary.
 */
export function Widget({
  heading,
  eyebrow,
  timestamp,
  stale,
  link,
  children,
  className,
}: {
  heading: string;
  eyebrow?: string;
  /** ISO string — rendered as "Updated 12 min ago". Omit if there's no live source. */
  timestamp?: string | null;
  /** Mark the widget's data as degraded (fallback source, cached last-known). */
  stale?: boolean;
  /** Optional "see all" style link at the top-right. */
  link?: { href: string; label: string };
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "flex min-h-[200px] flex-col gap-3 rounded-card border border-line bg-surface p-5 transition-shadow duration-200 hover:shadow-[0_18px_40px_-28px_rgba(0,0,0,0.35)]",
        className,
      )}
      aria-labelledby={`widget-${slug(heading)}`}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          {eyebrow && (
            <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute">{eyebrow}</span>
          )}
          <h3 id={`widget-${slug(heading)}`} className="text-[15px] leading-tight font-extrabold text-ink">
            {heading}
          </h3>
        </div>
        {link && (
          <Link href={link.href} className="text-[12px] leading-none font-bold text-redink no-underline hover:underline">
            {link.label}
          </Link>
        )}
      </header>
      <div className="flex-1">{children}</div>
      {(timestamp || stale) && (
        <footer className="flex items-center gap-2 border-t border-line pt-2.5 text-[11px] leading-none font-medium text-mute">
          {stale && <span className="inline-flex items-center gap-1 rounded-pill bg-wash px-2 py-1 text-[10px] font-bold text-redink">● STALE</span>}
          {timestamp && <RelativeTime iso={timestamp} />}
        </footer>
      )}
    </section>
  );
}

export function WidgetSkeleton({ heading }: { heading: string }) {
  return (
    <Widget heading={heading}>
      <div className="flex flex-col gap-3 pt-1" aria-busy="true" aria-live="polite">
        <div className="h-3.5 w-3/5 animate-pulse rounded-pill bg-sunk" />
        <div className="h-7 w-2/5 animate-pulse rounded-pill bg-sunk" />
        <div className="h-3 w-4/5 animate-pulse rounded-pill bg-sunk" />
      </div>
    </Widget>
  );
}

export function WidgetError({ heading, message, hint }: { heading: string; message?: string; hint?: string }) {
  return (
    <Widget heading={heading}>
      <div className="flex flex-col items-start gap-2 pt-1">
        <span className="inline-flex items-center gap-1.5 rounded-pill bg-wash px-2.5 py-1 text-[10.5px] font-bold text-redink">
          ● DATA UNAVAILABLE
        </span>
        <p className="text-[13px] leading-[1.45] font-normal text-mute">
          {message ?? "We couldn't reach this source right now. We'll try again on the next refresh."}
        </p>
        {hint && <p className="text-[12px] leading-[1.45] font-normal text-mute">{hint}</p>}
      </div>
    </Widget>
  );
}

export function WidgetEmpty({
  heading,
  title,
  body,
  action,
}: {
  heading: string;
  title: string;
  body: string;
  action?: { href: string; label: string };
}) {
  return (
    <Widget heading={heading}>
      <div className="flex flex-col items-start gap-2.5 pt-2">
        <span className="text-[14px] leading-tight font-extrabold text-ink">{title}</span>
        <p className="text-[12.5px] leading-[1.5] font-normal text-mute">{body}</p>
        {action && (
          <Link
            href={action.href}
            className="mt-1 inline-flex cursor-pointer items-center gap-1 text-[12.5px] leading-none font-bold text-redink underline underline-offset-[3px]"
          >
            {action.label} →
          </Link>
        )}
      </div>
    </Widget>
  );
}

/** Server-side "Updated X ago" label. Static snapshot of the fetch time. */
function RelativeTime({ iso }: { iso: string }) {
  // Date.now() is intentional — server components render per-request, so the
  // non-deterministic read is safe; the Compiler can't memoize it, which is
  // exactly what we want here (every request gets a fresh relative label).
  // eslint-disable-next-line react-hooks/purity
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  const label =
    minutes < 1 ? "Updated just now" :
    minutes < 60 ? `Updated ${minutes} min ago` :
    minutes < 1440 ? `Updated ${Math.floor(minutes / 60)} h ago` :
    `Updated ${Math.floor(minutes / 1440)} d ago`;
  return <span>{label}</span>;
}

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
