import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

type TagVariant = "delivered" | "transit" | "estimated" | "warning" | "archived";

interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: TagVariant;
  size?: "sm" | "md";
  children: ReactNode;
}

// The size lives here rather than in a caller's className: two competing text-size
// utilities on one element resolve by stylesheet order, not by which was written last.
const SIZES = { sm: "text-[10px]", md: "text-[11px]" };

// Outlined variants lose 1px of padding to their border so every tag is the same height.
const VARIANTS: Record<TagVariant, string> = {
  delivered: "bg-ink py-1.5 text-bg",
  transit: "bg-red py-1.5 text-white",
  estimated:
    "border border-red bg-[repeating-linear-gradient(135deg,var(--wash2)_0_2px,transparent_2px_6px)] py-[5px] text-redink",
  warning: "bg-wash py-1.5 text-redink",
  archived: "border border-line py-[5px] text-mute",
};

export function Tag({ variant = "archived", size = "md", className, children, ...props }: TagProps) {
  const classes = cn(
    "inline-flex items-center rounded-pill px-3 leading-none font-bold tracking-[0.08em] uppercase",
    SIZES[size],
    VARIANTS[variant],
    className,
  );
  return (
    <span className={classes} {...props}>
      {children}
    </span>
  );
}
