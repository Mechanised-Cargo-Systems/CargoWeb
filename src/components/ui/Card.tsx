import type { ElementType, HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  as?: ElementType;
  padding?: "s" | "m" | "l" | "xl" | "none";
  radius?: "sm" | "md" | "lg";
  tone?: "surface" | "ink" | "red" | "wash" | "sunk" | "transparent";
  hoverable?: boolean;
  children: ReactNode;
}

const PADDING = {
  none: "",
  s: "p-[18px]",
  m: "p-6",
  l: "p-7",
  xl: "p-10",
};

const RADIUS = {
  sm: "rounded-card-sm",
  md: "rounded-card",
  lg: "rounded-panel",
};

// Border colour lives with each tone so it never competes with a base value.
const TONE = {
  surface: "border-line bg-surface",
  // Fixed literal colours — this "always dark" emphasis card stays dark in both themes,
  // unlike ink/bg which invert between light and dark mode. The themed border keeps it
  // visibly distinct from the page background in dark mode, where the two darks are close.
  ink: "border-line bg-[#121110] text-[#f6f5f4]",
  red: "border-transparent bg-red text-white",
  wash: "border-line bg-wash",
  sunk: "border-transparent bg-sunk",
  transparent: "border-transparent bg-transparent",
};

export function Card({
  as: Component = "div",
  padding = "m",
  radius = "md",
  tone = "surface",
  hoverable,
  className,
  children,
  ...props
}: CardProps) {
  const classes = cn(
    "border transition-[transform,translate,scale,rotate,border-color,box-shadow] duration-250 ease-lift",
    PADDING[padding],
    RADIUS[radius],
    TONE[tone],
    hoverable && "hover:-translate-y-[3px] hover:border-red hover:shadow-[0_24px_40px_-22px_rgba(200,35,26,0.55)]",
    className,
  );

  return (
    <Component className={classes} {...props}>
      {children}
    </Component>
  );
}
