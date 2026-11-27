import { cn } from "@/lib/cn";
import type { RequestStatus } from "@/lib/supabase/types";
import { STATUS_LABELS } from "@/lib/data/requests.constants";

/**
 * Status pill — one map from pipeline position to color token so every
 * surface (dashboard, list, detail header) reads identically. The tone
 * progression (mute → ink → red) echoes "nothing happening → something
 * moving → acting now", not rainbow for its own sake.
 */

const TONES: Record<RequestStatus, { bg: string; dot: string; text: string }> = {
  draft:      { bg: "bg-sunk", dot: "bg-mute", text: "text-mute" },
  submitted:  { bg: "bg-sunk", dot: "bg-ink",  text: "text-ink" },
  in_review:  { bg: "bg-wash", dot: "bg-red",  text: "text-redink" },
  quoted:     { bg: "bg-wash", dot: "bg-red",  text: "text-redink" },
  confirmed:  { bg: "bg-red",  dot: "bg-white",text: "text-white" },
  in_transit: { bg: "bg-red",  dot: "bg-white animate-[mcsPulse_1.6s_infinite]", text: "text-white" },
  completed:  { bg: "bg-sunk", dot: "bg-ink",  text: "text-ink" },
  archived:   { bg: "bg-sunk", dot: "bg-mute", text: "text-mute" },
};

export function StatusPill({ status, size = "s" }: { status: RequestStatus; size?: "s" | "m" }) {
  const tone = TONES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill font-bold whitespace-nowrap",
        size === "s" ? "px-2 py-1 text-[10.5px] leading-none" : "px-3 py-1.5 text-[12px] leading-none",
        tone.bg,
        tone.text,
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 rounded-pill", tone.dot)} />
      {STATUS_LABELS[status]}
    </span>
  );
}
