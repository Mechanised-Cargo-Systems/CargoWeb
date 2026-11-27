"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";

// On a solid red surface the hair/glow tokens would disappear — use white instead.
const TONES = {
  default: {
    pattern: "text-hair opacity-55",
    road: "text-hair",
    glow: "bg-[radial-gradient(closest-side,var(--glow),transparent)]",
  },
  onRed: {
    pattern: "text-white opacity-30",
    road: "text-white/60",
    glow: "bg-[radial-gradient(closest-side,rgba(255,255,255,0.22),transparent)]",
  },
};

/**
 * Line-art of a container truck (cab on the right, so the convoy reads as
 * driving forward). Reused at two scales: faint pattern tile + the hero's
 * driving truck. Inherits `currentColor`, so it follows both themes for free.
 */
function TruckArt(props: { className?: string }) {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" {...props}>
      {/* trailer */}
      <rect x="0" y="2" width="52" height="24" rx="2.5" />
      {/* corrugation */}
      <path d="M8 2v24M16 2v24M24 2v24M32 2v24M40 2v24" strokeWidth="0.8" opacity="0.7" />
      {/* cab */}
      <path d="M56 26V11h10.5l6.5 8.5V26" />
      <path d="M58.5 13.5h7l4.5 6h-11.5z" strokeWidth="0.8" opacity="0.7" />
      {/* chassis + wheels */}
      <path d="M52 26h4" />
      <circle cx="10" cy="28.5" r="3.4" />
      <circle cx="20" cy="28.5" r="3.4" />
      <circle cx="62" cy="28.5" r="3.4" />
    </g>
  );
}

/** Container box line-art for the pattern tile. */
function ContainerArt() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round">
      <rect x="0" y="0" width="46" height="20" rx="2" />
      <path d="M7 0v20M14 0v20M21 0v20M28 0v20M35 0v20" strokeWidth="0.7" opacity="0.7" />
    </g>
  );
}

/**
 * Subtle animated background with a freight motif: a slow convoy of faint
 * container-truck line art panning forward, dashed "lane marking" lines, a
 * drifting glow blob — plus (on large hero-style surfaces) a little truck
 * driving across a road line at the bottom edge.
 *
 * Drop inside any `position:relative; overflow:hidden` container — give
 * sibling content `position:relative` so it stacks above this (z-index 0).
 * Every colour rides on theme tokens, so light/dark both work untouched.
 *
 * tone="onRed" swaps to white art for solid red surfaces (newsletter/CTA cards).
 */
export function AnimatedField({ blob = true, tone = "default" }: { blob?: boolean; tone?: "default" | "onRed" }) {
  const t = TONES[tone];
  const patternId = useId();

  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Convoy pattern — oversized and panned one full tile per loop so it repeats seamlessly. */}
      <svg
        className={cn(
          "absolute inset-y-0 -left-[280px] h-full w-[calc(100%+560px)] animate-[mcsConvoy_70s_linear_infinite] motion-reduce:animate-none",
          t.pattern,
        )}
      >
        <defs>
          <pattern id={patternId} width="280" height="190" patternUnits="userSpaceOnUse">
            {/* lane dashes */}
            <path d="M0 58h280" stroke="currentColor" strokeWidth="1" strokeDasharray="14 22" opacity="0.5" fill="none" />
            <path d="M0 153h280" stroke="currentColor" strokeWidth="1" strokeDasharray="14 22" opacity="0.5" fill="none" />
            {/* truck riding the first lane */}
            <g transform="translate(34 26)">
              <TruckArt />
            </g>
            {/* stacked containers between lanes */}
            <g transform="translate(176 96)">
              <ContainerArt />
            </g>
            <g transform="translate(183 74)">
              <ContainerArt />
            </g>
            {/* second, smaller truck riding the second lane */}
            <g transform="translate(96 128) scale(0.62)">
              <TruckArt />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>

      {/* Drifting glow — unchanged from the original design language. */}
      <div
        className={cn(
          "absolute -top-[35%] left-1/2 h-[70%] min-h-[420px] w-[min(1100px,170vw)] animate-[mcsDriftGlow_22s_ease-in-out_infinite]",
          t.glow,
        )}
      />
      {blob && (
        <div
          className={cn(
            "absolute -right-[10%] -bottom-[20%] size-[min(560px,90vw)] animate-[mcsFloatBlob_26s_ease-in-out_infinite] opacity-70",
            t.glow,
          )}
        />
      )}

      {/* Road edge: dashed line scrolling backwards + a truck driving across. Hero-scale surfaces only. */}
      {blob && (
        <div className={cn("absolute inset-x-0 bottom-0 h-12", t.road)}>
          <div className="absolute inset-x-0 bottom-3 h-px animate-[mcsRoad_1.6s_linear_infinite] bg-[repeating-linear-gradient(90deg,currentColor_0_18px,transparent_18px_48px)] opacity-45 motion-reduce:animate-none" />
          <svg
            viewBox="0 0 72 33"
            className="absolute bottom-[17px] h-[26px] w-[57px] animate-[mcsDrive_38s_linear_infinite] opacity-70 motion-reduce:hidden"
          >
            <TruckArt />
          </svg>
        </div>
      )}
    </div>
  );
}
