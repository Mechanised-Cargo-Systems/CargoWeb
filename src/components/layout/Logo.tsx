import Link from "next/link";
import { cn } from "@/lib/cn";

interface LogoProps {
  size?: number;
  withWordmark?: boolean;
  href?: string | null;
  className?: string;
}

/**
 * Three container corrugations on a squircle tile (radius = 33% of tile size).
 * Placeholder mark until the company supplies its own logo.
 */
export function Logo({ size = 44, withWordmark = false, href = "/", className }: LogoProps) {
  const radius = Math.round(size * 0.33);
  const iconSize = Math.round(size * 0.55);

  const tile = (
    <span
      className={cn(
        "inline-flex flex-none items-center justify-center bg-red transition-transform duration-250 ease-lift group-hover/link:scale-106 group-hover/link:-rotate-8",
        className,
      )}
      style={{ width: size, height: size, borderRadius: radius }}
    >
      <svg width={iconSize} height={iconSize} viewBox="0 0 28 28" aria-hidden="true">
        <rect x="6" y="6" width="3" height="16" rx="1.5" fill="#fff" />
        <rect x="12.5" y="6" width="3" height="16" rx="1.5" fill="#fff" />
        <rect x="19" y="6" width="3" height="16" rx="1.5" fill="#fff" />
      </svg>
    </span>
  );

  const content = withWordmark ? (
    <span className="inline-flex items-center gap-3.5">
      {tile}
      <span className="flex flex-col gap-[5px] text-ink">
        <span className="text-[22px] leading-none font-extrabold tracking-[0.06em]">MECHANISED</span>
        <span className="text-xs leading-none font-medium tracking-[0.2em] opacity-70">CARGO SYSTEMS</span>
      </span>
    </span>
  ) : (
    tile
  );

  if (!href) return content;

  return (
    <Link href={href} aria-label="Mechanised Cargo Systems — home" className="group/link inline-flex text-inherit no-underline">
      {content}
    </Link>
  );
}
