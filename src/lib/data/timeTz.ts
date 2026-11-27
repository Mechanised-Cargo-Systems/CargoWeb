import type { OperatingWindow } from "./operations";

/**
 * Figure out whether a facility is open right now, in Africa/Dar_es_Salaam
 * local time. Uses `Intl.DateTimeFormat` to avoid shipping a timezone
 * library — the Node/browser Intl db has the right rules for EAT.
 *
 * EAT (UTC+3) has no daylight-saving transitions, so the check boils down
 * to "what hour is it now in EAT, and which days-of-week do we care about?".
 */

export interface OpenState {
  open: boolean;
  /** Human copy for the badge, e.g. "Open · closes in 2h" or "Closed · opens Mon 06:00". */
  label: string;
  /** "open" | "closing-soon" | "closed" — map to color tokens. */
  tone: "open" | "closing" | "closed";
  /** Current hours row that matched (if any) — handy for tooltips. */
  current?: OperatingWindow;
}

/** Return 0=Sun, 1=Mon, …, 6=Sat in the Dar es Salaam timezone. */
function darDayAndHour(now: Date = new Date()): { dow: number; hour: number; minute: number } {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Dar_es_Salaam",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = fmt.formatToParts(now);
  const weekdayStr = parts.find((p) => p.type === "weekday")?.value ?? "Sun";
  const hourStr = parts.find((p) => p.type === "hour")?.value ?? "0";
  const minuteStr = parts.find((p) => p.type === "minute")?.value ?? "0";
  const map: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return { dow: map[weekdayStr] ?? 0, hour: parseInt(hourStr, 10), minute: parseInt(minuteStr, 10) };
}

function windowAppliesToday(w: OperatingWindow, dow: number): boolean {
  // dow: Sun=0 … Sat=6
  if (w.days === "mon_fri") return dow >= 1 && dow <= 5;
  if (w.days === "mon_sat") return dow >= 1 && dow <= 6;
  return true; // mon_sun
}

function formatHour(hour24: number): string {
  if (hour24 === 24) return "midnight";
  if (hour24 === 0) return "midnight";
  if (hour24 === 12) return "noon";
  return `${String(hour24).padStart(2, "0")}:00`;
}

/** Compute the open/closed status of a facility *right now*. */
export function statusFor(windows: OperatingWindow[], now: Date = new Date()): OpenState {
  const { dow, hour, minute } = darDayAndHour(now);
  const todayWindows = windows.filter((w) => windowAppliesToday(w, dow));

  for (const w of todayWindows) {
    const insideHours = hour >= w.opensHour && (hour < w.closesHour || w.closesHour === 24);
    if (insideHours) {
      const hoursLeft = w.closesHour - hour - (minute > 0 ? 1 : 0);
      if (w.closesHour === 24) {
        return { open: true, label: "Open · 24/7", tone: "open", current: w };
      }
      if (hoursLeft <= 1) {
        return {
          open: true,
          label: `Open · closes ${formatHour(w.closesHour)}`,
          tone: "closing",
          current: w,
        };
      }
      return {
        open: true,
        label: `Open · until ${formatHour(w.closesHour)}`,
        tone: "open",
        current: w,
      };
    }
  }

  // Closed right now — find next opening. For simplicity we tell the user
  // "opens tomorrow" or "opens Mon 06:00" based on the first window.
  const nextWindow = windows[0];
  if (!nextWindow) return { open: false, label: "Closed", tone: "closed" };

  const applyToday = windowAppliesToday(nextWindow, dow);
  if (applyToday && hour < nextWindow.opensHour) {
    return {
      open: false,
      label: `Closed · opens ${formatHour(nextWindow.opensHour)}`,
      tone: "closed",
      current: nextWindow,
    };
  }

  // Otherwise guesstimate "tomorrow". Good enough for MVP — a precise
  // multi-day next-open calculation lands in v1.
  return {
    open: false,
    label: `Closed · opens tomorrow ${formatHour(nextWindow.opensHour)}`,
    tone: "closed",
    current: nextWindow,
  };
}
