import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "outline" | "ghost";
  size?: "s" | "m";
  "aria-label": string;
}

const VARIANTS = {
  outline: "border-line bg-surface hover:border-red",
  ghost: "border-transparent hover:bg-sunk",
};

const SIZES = {
  m: "size-[46px] rounded-[15px]",
  s: "size-9 rounded-control",
};

export function IconButton({ children, variant = "outline", size = "m", className, ...props }: IconButtonProps) {
  const classes = cn(
    "inline-flex flex-none cursor-pointer items-center justify-center border text-ink transition-[background,border-color] duration-200 ease-lift",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
  return (
    <button type="button" className={classes} {...props}>
      {children}
    </button>
  );
}
