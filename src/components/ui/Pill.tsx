import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Shared dot-pill shell for every status / congestion / open-closed badge.
 * Each surface keeps its own palette (the tone→colour maps differ), so the
 * caller passes the shell colours via `className` and the dot colour via
 * `dotClassName`; this component just keeps the geometry (inline-flex, rounded,
 * padding, the 1.5px dot) identical everywhere so the badges can't drift apart.
 * `size` matches the two sizes already in use. Presentational — server/client safe.
 */
export function Pill({
  children,
  className,
  dotClassName,
  size = "s",
  title,
}: {
  children: ReactNode;
  className?: string;
  dotClassName?: string;
  size?: "s" | "m";
  title?: string;
}) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill font-bold whitespace-nowrap",
        size === "m" ? "px-3 py-1.5 text-[12px] leading-none" : "px-2 py-1 text-[10.5px] leading-none",
        className,
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 rounded-pill", dotClassName)} />
      {children}
    </span>
  );
}
