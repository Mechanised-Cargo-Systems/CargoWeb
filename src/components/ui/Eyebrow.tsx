import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * The small uppercase section label used across the portal and marketing cards
 * ("DOCUMENTS", "THREAD", "1 USD BUYS", …). Previously ~19 inline copies of the
 * same class string; one component keeps the tracking/weight/size consistent and
 * lets a future tweak land everywhere. Presentational only — safe in server and
 * client components.
 */
export function Eyebrow({
  children,
  size = "sm",
  className,
}: {
  children: ReactNode;
  /** sm = 10.5px (default), md = 11px — matches the two sizes already in use. */
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "leading-none font-bold tracking-[0.14em] text-mute",
        size === "md" ? "text-[11px]" : "text-[10.5px]",
        className,
      )}
    >
      {children}
    </span>
  );
}
