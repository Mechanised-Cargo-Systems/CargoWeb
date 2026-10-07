"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { LANES } from "@/lib/quote";
import type { QuoteResult } from "@/lib/quote";
import {
  CARGO_TYPE_LABELS,
  MODE_LABELS,
  MODE_OPTIONS,
  formatUsd,
  type CargoType,
  type FreightMode,
} from "@/lib/freight";
import { company } from "@/content/site";

type Status = "idle" | "loading" | "success" | "error";

function firstLaneFor(mode: FreightMode): string {
  return LANES.find((lane) => lane.modes[mode])?.id ?? LANES[0].id;
}

export function QuoteEstimator() {
  const { addToast } = useToast();
  const [mode, setMode] = useState<FreightMode>("sea");
  const [laneId, setLaneId] = useState(() => firstLaneFor("sea"));
  const [cargoType, setCargoType] = useState<CargoType>("general");
  const [weightKg, setWeightKg] = useState("");
  const [volumeCbm, setVolumeCbm] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<QuoteResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const availableLanes = LANES.filter((lane) => lane.modes[mode]);
  const regions = Array.from(new Set(availableLanes.map((lane) => lane.region)));

  function handleModeChange(nextMode: FreightMode) {
    setMode(nextMode);
    const stillValid = LANES.find((lane) => lane.id === laneId)?.modes[nextMode];
    if (!stillValid) setLaneId(firstLaneFor(nextMode));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setErrorMessage(null);

    const payload: Record<string, unknown> = { laneId, mode, cargoType };
    if (mode === "sea") payload.volumeCbm = Number(volumeCbm);
    else payload.weightKg = Number(weightKg);

    try {
      const res = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setErrorMessage(data?.error?.message ?? "Couldn't calculate that estimate.");
        return;
      }
      setResult(data.result as QuoteResult);
      setStatus("success");
    } catch {
      setStatus("error");
      setErrorMessage("Network error — check your connection and try again.");
      addToast({ variant: "error", message: "Couldn't reach the estimate service." });
    }
  }

  const mailBody = result
    ? `Hi, I'd like a firm quote for:\n\nMode: ${MODE_LABELS[result.mode]}\nDestination: ${result.lane.label}\nCargo type: ${CARGO_TYPE_LABELS[result.cargoType]}\nIndicative estimate: ${formatUsd(result.costLowUsd)}–${formatUsd(result.costHighUsd)}\n\n(Sent from the mechanisedtz.com estimator)`
    : "";

  return (
    <section id="quote" className="scroll-mt-25 px-6 pt-10 pb-15 sm:px-[clamp(24px,5vw,56px)] sm:pt-10 sm:pb-20">
      <div className="mx-auto max-w-content">
        <SectionHeader eyebrow="INSTANT ESTIMATE" title="What would it cost to move this?" size="sm">
          <p className="max-w-[520px] text-[15px] leading-normal font-normal text-mute">
            Pick a mode, a destination, and roughly how much you&apos;re shipping — we&apos;ll ballpark the cost and
            transit time instantly.
          </p>
        </SectionHeader>

        <div className="grid grid-cols-1 gap-4 rounded-panel border border-line bg-surface p-[clamp(20px,3vw,28px)] min-[800px]:grid-cols-2 min-[800px]:gap-7">
          <form className="flex flex-col gap-3.5" onSubmit={handleSubmit}>
            <SegmentedTabs options={MODE_OPTIONS} value={mode} onChange={handleModeChange} aria-label="Freight mode" />

            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] leading-none font-bold tracking-[0.08em] text-mute">Destination</span>
              <select
                className="rounded-input border border-line bg-sunk px-3.5 py-[13px] text-[15px] leading-none font-medium text-ink transition-[border-color,box-shadow] duration-200 ease-lift focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none"
                value={laneId}
                onChange={(e) => setLaneId(e.target.value)}
                aria-label="Destination"
              >
                {regions.map((region) => (
                  <optgroup key={region} label={region}>
                    {availableLanes
                      .filter((lane) => lane.region === region)
                      .map((lane) => (
                        <option key={lane.id} value={lane.id}>
                          {lane.label}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>

            {mode === "sea" ? (
              <label className="flex flex-col gap-1.5">
                <span className="text-[11px] leading-none font-bold tracking-[0.08em] text-mute">Volume (CBM)</span>
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  inputMode="decimal"
                  placeholder="e.g. 4.5"
                  className="rounded-input border border-line bg-sunk px-3.5 py-[13px] text-[15px] leading-none font-medium text-ink transition-[border-color,box-shadow] duration-200 ease-lift focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none"
                  value={volumeCbm}
                  onChange={(e) => setVolumeCbm(e.target.value)}
                />
              </label>
            ) : (
              <label className="flex flex-col gap-1.5">
                <span className="text-[11px] leading-none font-bold tracking-[0.08em] text-mute">Weight (kg)</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  placeholder="e.g. 250"
                  className="rounded-input border border-line bg-sunk px-3.5 py-[13px] text-[15px] leading-none font-medium text-ink transition-[border-color,box-shadow] duration-200 ease-lift focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                />
              </label>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] leading-none font-bold tracking-[0.08em] text-mute">Cargo type</span>
              <select
                className="rounded-input border border-line bg-sunk px-3.5 py-[13px] text-[15px] leading-none font-medium text-ink transition-[border-color,box-shadow] duration-200 ease-lift focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none"
                value={cargoType}
                onChange={(e) => setCargoType(e.target.value as CargoType)}
                aria-label="Cargo type"
              >
                {Object.entries(CARGO_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <Button type="submit" variant="primary" disabled={status === "loading"}>
              {status === "loading" ? "Calculating…" : "Get instant estimate"}
            </Button>
          </form>

          <div className="flex min-h-[160px] rounded-card-sm bg-wash p-5" aria-live="polite">
            {status === "idle" && (
              <p className="m-auto max-w-[220px] text-center text-[13.5px] leading-normal font-medium text-mute">Fill in the form — your estimate will appear here.</p>
            )}
            {status === "loading" && (
              <div className="flex w-full flex-col gap-2.5 self-start">
                <Skeleton width="60%" height="12px" />
                <Skeleton width="85%" height="22px" />
                <Skeleton width="40%" height="12px" />
              </div>
            )}
            {status === "error" && <p className="m-auto max-w-[260px] text-center text-sm leading-normal font-semibold text-redink">{errorMessage}</p>}
            {status === "success" && result && (
              <div className="flex w-full animate-[mcsIn_0.3s_backwards] flex-col gap-1.5">
                <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-redink">ESTIMATED COST</span>
                <span className="text-[length:clamp(28px,4vw,38px)] leading-none font-black tracking-[-0.03em]">
                  {formatUsd(result.costLowUsd)}–{formatUsd(result.costHighUsd)}
                </span>
                <span className="text-[13px] leading-[1.4] font-semibold text-mute">
                  {result.lane.label} · {MODE_LABELS[result.mode]} · {result.transitDaysLow}–{result.transitDaysHigh}{" "}
                  day transit
                </span>
                <p className="mt-1 text-xs leading-[1.4] font-normal text-mute italic">Indicative only — confirmed by our team before booking.</p>
                <div className="mt-2.5 flex flex-wrap gap-3.5">
                  <a
                    href={`mailto:${company.email}?subject=${encodeURIComponent("Quote request: " + result.lane.label)}&body=${encodeURIComponent(mailBody)}`}
                    className="text-[13.5px] leading-none font-bold text-redink underline underline-offset-[3px]"
                  >
                    Email this estimate →
                  </a>
                  <Link href="/solutions" className="text-[13.5px] leading-none font-bold text-redink underline underline-offset-[3px]">
                    Browse services →
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
