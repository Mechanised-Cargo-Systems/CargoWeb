import Link from "next/link";
import { getMarkets } from "@/lib/data/markets";
import { getWeather } from "@/lib/data/weather";
import { getVessels, isCargoLike, classifyCongestion } from "@/lib/data/vessels";
import { pendingCount } from "@/lib/data/requests";
import { isSupabaseConfigured } from "@/lib/supabase/server";

/**
 * Compact "today's numbers" ribbon above the main widget grid. Three or
 * four facts the user scans in two seconds and either moves on (because
 * everything's normal) or clicks into for depth. Keeps anonymous-style
 * repeat visits cheap — someone checking the rate takes 3 seconds here
 * versus 30 seconds in a dedicated markets page.
 *
 * Each chip is a self-contained server component so a single slow source
 * only hides one chip, not the whole strip.
 */
export function ChipStrip() {
  // Edge-fade mask hints at scrollability on narrow viewports where all four
  // chips don't fit inline — otherwise the row looks like a cramped block.
  // The mask stays applied at every width because it harmlessly fades at zero
  // alpha when there's no overflow.
  return (
    <div
      className="-mx-6 overflow-x-auto px-6 pb-1 sm:-mx-10 sm:px-10 [&::-webkit-scrollbar]:hidden"
      style={{
        maskImage:
          "linear-gradient(to right, transparent 0, black 24px, black calc(100% - 24px), transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to right, transparent 0, black 24px, black calc(100% - 24px), transparent 100%)",
      }}
    >
      <div className="flex snap-x snap-mandatory gap-2">
        <RateChip />
        <WeatherChip />
        <PortChip />
        <PendingChip />
      </div>
    </div>
  );
}

function ChipShell({
  children,
  tone = "default",
  href,
}: {
  children: React.ReactNode;
  tone?: "default" | "red";
  href?: string;
}) {
  const classes =
    "flex min-w-max shrink-0 snap-start items-center gap-3 rounded-pill border px-4 py-2.5 text-[12px] leading-none font-semibold no-underline transition-transform duration-200 hover:-translate-y-0.5" +
    (tone === "red"
      ? " border-red bg-red text-white"
      : " border-line bg-surface text-ink");
  if (href) return <Link href={href} className={classes}>{children}</Link>;
  return <div className={classes}>{children}</div>;
}

async function RateChip() {
  const r = await getMarkets();
  if (!r.ok) {
    return (
      <ChipShell>
        <span className="text-[10px] font-bold tracking-[0.1em] text-mute">USD/TZS</span>
        <span className="font-mono text-[12.5px] font-extrabold text-mute">—</span>
      </ChipShell>
    );
  }
  return (
    <ChipShell>
      <span className="text-[10px] font-bold tracking-[0.1em] text-mute">USD → TZS</span>
      <span className="font-mono text-[13px] font-extrabold text-ink">{r.data.rates.TZS.toLocaleString()}</span>
    </ChipShell>
  );
}

async function WeatherChip() {
  const w = await getWeather();
  if (!w.ok || w.data.length === 0) {
    return (
      <ChipShell>
        <span className="text-[10px] font-bold tracking-[0.1em] text-mute">DAR</span>
        <span className="text-[12.5px] font-extrabold text-mute">—</span>
      </ChipShell>
    );
  }
  const dar = w.data[0];
  return (
    <ChipShell>
      <span className="text-[10px] font-bold tracking-[0.1em] text-mute">DAR</span>
      <span className="text-[12.5px] font-extrabold text-ink">{dar.temperature}°</span>
      <span className="text-[11.5px] font-semibold text-mute">{dar.conditionLabel}</span>
    </ChipShell>
  );
}

async function PortChip() {
  const v = await getVessels();
  if (!v.ok) {
    return (
      <ChipShell>
        <span className="text-[10px] font-bold tracking-[0.1em] text-mute">DAR PORT</span>
        <span className="inline-flex size-2 rounded-pill bg-mute" aria-hidden="true" />
        <span className="text-[11.5px] font-semibold text-mute">no feed</span>
      </ChipShell>
    );
  }
  const cargo = v.data.dar.filter((x) => isCargoLike(x.shipType)).length;
  const total = v.data.dar.length;
  // Free AIS tier has sparse East Africa coverage — a 0 total reads as
  // "clear port", which is misleading. Be honest when the window is empty.
  if (total === 0) {
    return (
      <ChipShell>
        <span className="text-[10px] font-bold tracking-[0.1em] text-mute">DAR PORT</span>
        <span className="inline-flex size-2 rounded-pill bg-mute" aria-hidden="true" />
        <span className="text-[11.5px] font-semibold text-mute">AIS · limited coverage</span>
      </ChipShell>
    );
  }
  const level = classifyCongestion(cargo);
  const tone = level === "busy" ? "bg-red" : level === "moderate" ? "bg-red/60" : "bg-ink";
  const label = level;
  return (
    <ChipShell>
      <span className="text-[10px] font-bold tracking-[0.1em] text-mute">DAR PORT</span>
      <span className={`inline-flex size-2 rounded-pill ${tone}`} aria-hidden="true" />
      <span className="text-[11.5px] font-semibold text-ink">{total} vsl · {label}</span>
    </ChipShell>
  );
}

async function PendingChip() {
  const count = isSupabaseConfigured() ? await pendingCount() : 0;
  return (
    <ChipShell href="/portal/requests" tone={count > 0 ? "red" : "default"}>
      <span className={"text-[10px] font-bold tracking-[0.1em] " + (count > 0 ? "text-white/80" : "text-mute")}>
        YOUR PENDING
      </span>
      <span className={"text-[12.5px] font-extrabold " + (count > 0 ? "text-white" : "text-ink")}>{count}</span>
    </ChipShell>
  );
}
