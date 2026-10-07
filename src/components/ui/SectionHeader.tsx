import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  /** Longer titles read better a notch smaller — defaults to the standard size. */
  size?: "md" | "sm";
  children?: ReactNode;
  className?: string;
}

const TITLE = {
  md: "text-[length:clamp(32px,5vw,56px)] leading-none tracking-[-0.03em]",
  sm: "text-[length:clamp(28px,4vw,44px)] leading-[1.05] tracking-tight",
};

export function SectionHeader({ eyebrow, title, size = "md", children, className }: SectionHeaderProps) {
  return (
    <div className={cn("mb-7 flex flex-col gap-3.5", className)}>
      <span className="self-start rounded-pill bg-wash px-2.5 py-[5px] text-[11px] leading-none font-bold tracking-[0.08em] text-redink">
        {eyebrow}
      </span>
      <h2 className={cn("font-black", TITLE[size])}>{title}</h2>
      {children}
    </div>
  );
}
