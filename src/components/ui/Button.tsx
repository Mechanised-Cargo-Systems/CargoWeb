import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { ArrowRightIcon } from "../icons";

type Variant = "primary" | "secondary" | "inverse" | "ghost";

type CommonProps = {
  variant?: Variant;
  /** Shows the trailing arrow chip (primary/inverse only). */
  withArrow?: boolean;
  children: ReactNode;
  className?: string;
};

type ButtonAsButton = CommonProps &
  ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };

type ButtonAsLink = CommonProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

const BASE =
  "inline-flex cursor-pointer items-center gap-3 rounded-button border py-3.5 text-sm leading-none font-bold whitespace-nowrap no-underline transition-transform duration-200 ease-lift disabled:cursor-not-allowed disabled:opacity-45";

// Padding, border colour, and hover lift live per variant so none of them fight the base.
const LIFT = "px-5 hover:-translate-y-0.5 disabled:transform-none";

const VARIANTS: Record<Variant, string> = {
  primary: cn(
    LIFT,
    "relative overflow-hidden border-transparent bg-red text-white hover:scale-102",
    // Hover shine sweep — a light diagonal highlight crosses the button; snaps back instantly on leave.
    "after:pointer-events-none after:absolute after:inset-0 after:-translate-x-[130%] after:bg-[linear-gradient(115deg,transparent_30%,rgba(255,255,255,0.32)_45%,rgba(255,255,255,0.32)_50%,transparent_65%)] hover:after:translate-x-[130%] hover:after:transition-transform hover:after:duration-700 hover:after:ease-[ease]",
  ),
  secondary: cn(LIFT, "border-line bg-surface text-ink"),
  inverse: cn(LIFT, "border-transparent bg-ink text-bg"),
  ghost: "border-transparent px-1 text-redink underline underline-offset-4 hover:text-red",
};

const ARROW_CHIP: Record<Variant, string> = {
  primary: "bg-white/20",
  inverse: "bg-white/20",
  secondary: "bg-wash text-redink",
  ghost: "bg-wash text-redink",
};

export function Button({ variant = "primary", withArrow, children, className, ...props }: ButtonProps) {
  const classes = cn(BASE, VARIANTS[variant], className);

  const content = (
    <>
      {children}
      {withArrow && (
        <span
          className={cn("inline-flex size-6 flex-none items-center justify-center rounded-lg", ARROW_CHIP[variant])}
          aria-hidden="true"
        >
          <ArrowRightIcon size={14} />
        </span>
      )}
    </>
  );

  if ("href" in props && props.href) {
    const { href, ...rest } = props as ButtonAsLink;
    return (
      <Link href={href} className={classes} {...rest}>
        {content}
      </Link>
    );
  }

  const rest = props as ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <button className={classes} {...rest}>
      {content}
    </button>
  );
}
