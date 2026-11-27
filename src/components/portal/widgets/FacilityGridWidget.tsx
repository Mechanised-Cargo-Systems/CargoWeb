import { BORDERS, ICDS, WEIGHBRIDGES, type Facility } from "@/lib/data/operations";
import { statusFor } from "@/lib/data/timeTz";
import { Widget } from "./Widget";
import { cn } from "@/lib/cn";

/**
 * Generic facility-grid widget. One component renders Borders, ICDs, and
 * Weighbridges — same shape, different data, same open/closed heuristic
 * against Dar es Salaam local time.
 *
 * Open/closed is deliberate: no AIS, no third-party API. The posted
 * operating hours get translated into a live "open now · until 18:00" or
 * "closed · opens tomorrow 06:00" badge. Honest and reliable — and the
 * admin UI in Chunk 9 adds an override for days a facility is unexpectedly
 * closed (strike, system down).
 */
function FacilityGrid({ facilities, heading, eyebrow }: { facilities: Facility[]; heading: string; eyebrow: string }) {
  return (
    <Widget heading={heading} eyebrow={eyebrow} timestamp={new Date().toISOString()} className="min-h-[220px]">
      <div className="flex flex-col gap-3">
        {facilities.map((f) => {
          const status = statusFor(f.windows);
          return (
            <div key={f.id} className="flex items-start justify-between gap-3 border-t border-line pt-2.5 first:border-none first:pt-0">
              <div className="flex min-w-0 flex-col">
                <span className="text-[13px] leading-tight font-extrabold text-ink">{f.name}</span>
                <span className="truncate text-[11px] leading-tight font-medium text-mute">{f.region}</span>
              </div>
              <span
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-pill px-2 py-1 text-[10.5px] leading-none font-bold whitespace-nowrap",
                  status.tone === "open" && "bg-sunk text-ink",
                  status.tone === "closing" && "bg-wash text-redink",
                  status.tone === "closed" && "bg-sunk text-mute",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-1.5 rounded-pill",
                    status.tone === "open" && "bg-ink",
                    status.tone === "closing" && "bg-red",
                    status.tone === "closed" && "bg-mute",
                  )}
                />
                {status.label}
              </span>
            </div>
          );
        })}
      </div>
    </Widget>
  );
}

export function BordersWidget() {
  return <FacilityGrid facilities={BORDERS} heading="Border posts" eyebrow="OPERATIONS · EAC CORRIDOR" />;
}

export function ICDsWidget() {
  return <FacilityGrid facilities={ICDS} heading="ICDs" eyebrow="OPERATIONS · DAR DEPOTS" />;
}

export function WeighbridgesWidget() {
  return <FacilityGrid facilities={WEIGHBRIDGES} heading="Weighbridges" eyebrow="OPERATIONS · A7 CORRIDOR" />;
}
