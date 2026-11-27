import { getVessels, isCargoLike } from "@/lib/data/vessels";
import { PORTS } from "@/lib/data/operations";
import { statusFor } from "@/lib/data/timeTz";
import { Widget } from "./Widget";
import { cn } from "@/lib/cn";

/**
 * Port status widget — three Tanzanian commercial ports side-by-side on the
 * dashboard, each with a live vessel count derived from AIS plus a computed
 * open/closed badge. Congestion score is a simple rule: every 3 cargo-ish
 * vessels inside the bounding box bump us one level, capped at Red.
 */
export async function PortStatusWidget() {
  const outcome = await getVessels();

  // Vessel feed is best-effort — if it fails, we still render the ports
  // with operating-hours info; the vessel counts just show "—".
  const vesselOk = outcome.ok;
  const snapshot = outcome.ok ? outcome.data : { dar: [], tanga: [], mtwara: [] };
  const timestamp = outcome.ok ? outcome.fetchedAt : undefined;
  const errorNote = !outcome.ok ? outcome.error : undefined;

  return (
    <Widget
      heading="Ports"
      eyebrow="OPERATIONS · LIVE VESSELS"
      timestamp={timestamp}
      stale={!vesselOk}
      link={{ href: "https://www.ports.go.tz/", label: "TPA" }}
      className="min-h-[220px]"
    >
      <div className="flex flex-col gap-3">
        {PORTS.map((port) => {
          const vessels = snapshot[port.id as "dar" | "tanga" | "mtwara"] ?? [];
          const cargoCount = vessels.filter((v) => isCargoLike(v.shipType)).length;
          const status = statusFor(port.windows);
          const congestion = congestionLevel(cargoCount);
          return (
            <div key={port.id} className="flex items-center justify-between gap-3 border-t border-line pt-2.5 first:border-none first:pt-0">
              <div className="flex min-w-0 flex-col">
                <span className="text-[13px] leading-tight font-extrabold text-ink">{port.name}</span>
                <span className="truncate text-[11px] leading-tight font-medium text-mute">{port.region}</span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <StatusPill tone={status.tone === "open" ? "ink" : status.tone === "closing" ? "red" : "mute"}>
                  {status.tone === "open" ? "Open · 24/7" : status.label}
                </StatusPill>
                <CongestionPill level={congestion} vesselOk={vesselOk} count={vessels.length} />
              </div>
            </div>
          );
        })}
      </div>
      {errorNote ? (
        <p className="mt-3 text-[11px] leading-[1.4] font-medium text-mute">
          Vessel feed: {errorNote} — reopening on the next refresh.
        </p>
      ) : (
        <p className="mt-3 text-[11px] leading-[1.4] font-medium text-mute">
          AIS counts via the free aisstream.io tier — East Africa coverage is sparse, so a zero count means
          &ldquo;none reporting&rdquo; not necessarily &ldquo;none present.&rdquo; Operating hours above are
          authoritative.
        </p>
      )}
    </Widget>
  );
}

function congestionLevel(cargoCount: number): "green" | "amber" | "red" {
  if (cargoCount >= 9) return "red";
  if (cargoCount >= 5) return "amber";
  return "green";
}

function StatusPill({ children, tone }: { children: React.ReactNode; tone: "ink" | "red" | "mute" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill px-2 py-1 text-[10.5px] leading-none font-bold whitespace-nowrap",
        tone === "ink" && "bg-sunk text-ink",
        tone === "red" && "bg-wash text-redink",
        tone === "mute" && "bg-sunk text-mute",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-pill",
          tone === "ink" && "bg-ink",
          tone === "red" && "bg-red",
          tone === "mute" && "bg-mute",
        )}
      />
      {children}
    </span>
  );
}

function CongestionPill({
  level,
  vesselOk,
  count,
}: {
  level: "green" | "amber" | "red";
  vesselOk: boolean;
  count: number;
}) {
  // Honest handling of the free AIS tier: when the feed is up but the window
  // is empty, don't paint it green/"clear" — that misrepresents sparse data
  // as calm traffic. Render it as a neutral "no data" marker instead.
  const sparseAis = vesselOk && count === 0;
  const tone =
    !vesselOk ? "mute" :
    sparseAis ? "mute" :
    level === "green" ? "green" :
    level === "amber" ? "amber" : "red";
  const label = !vesselOk ? "no feed" : sparseAis ? "no AIS data" : `${count} vsl`;
  const title =
    !vesselOk ? "Vessel feed unavailable; operating hours shown above." :
    sparseAis ? "Free AIS tier returned no reports for this window — East Africa coverage is sparse; this isn't a port-is-empty signal." :
    `${count} vessels in port + anchorage (AIS). Rule: ≤4 → Green, 5-8 → Amber, ≥9 → Red (cargo-class vessels only).`;
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill px-2 py-1 text-[10.5px] leading-none font-bold whitespace-nowrap",
        tone === "green" && "bg-[color-mix(in_oklab,var(--sunk),green_12%)] text-ink",
        tone === "amber" && "bg-wash text-redink",
        tone === "red" && "bg-red text-white",
        tone === "mute" && "bg-sunk text-mute",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-pill",
          tone === "green" && "bg-[color-mix(in_oklab,var(--ink),lime_60%)]",
          tone === "amber" && "bg-red",
          tone === "red" && "bg-white",
          tone === "mute" && "bg-mute",
        )}
      />
      {label}
    </span>
  );
}
