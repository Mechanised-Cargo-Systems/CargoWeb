import { cn } from "@/lib/cn";

// On a solid red surface the red-tinted glow/dots would disappear — use white instead.
const TONES = {
  default: {
    dots: "before:bg-[radial-gradient(circle_at_1px_1px,var(--hair)_1.2px,transparent_0)] before:opacity-60",
    glow: "bg-[radial-gradient(closest-side,var(--glow),transparent)]",
  },
  onRed: {
    dots: "before:bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.35)_1.2px,transparent_0)] before:opacity-50",
    glow: "bg-[radial-gradient(closest-side,rgba(255,255,255,0.22),transparent)]",
  },
};

/**
 * Subtle animated background: a slowly panning dotted grid plus drifting glow
 * blob(s). Drop inside any `position:relative; overflow:hidden` container —
 * give sibling content `position:relative` so it stacks above this (z-index 0).
 *
 * tone="onRed" swaps the dot/glow colors for use on a solid red surface (e.g.
 * the newsletter/CTA cards), where the default red-tinted glow would disappear.
 */
export function AnimatedField({ blob = true, tone = "default" }: { blob?: boolean; tone?: "default" | "onRed" }) {
  const t = TONES[tone];
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 z-0 overflow-hidden",
        "before:absolute before:-inset-[30px] before:animate-[mcsDriftGrid_40s_linear_infinite] before:bg-size-[26px_26px]",
        t.dots,
      )}
      aria-hidden="true"
    >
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
    </div>
  );
}
