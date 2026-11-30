"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { Button } from "@/components/ui/Button";
import { LANES, estimateShipment, DUTY_BANDS } from "@/lib/quote";
import type { QuoteResult, DutyBand } from "@/lib/quote";
import {
  CARGO_TYPE_LABELS,
  MODE_LABELS,
  MODE_OPTIONS,
  formatUsd,
  type CargoType,
  type FreightMode,
} from "@/lib/freight";
import { company } from "@/content/site";
import { useToast } from "@/components/ui/Toast";
import { downloadPdf } from "@/lib/pdf";

type Status = "idle" | "success" | "error";

function firstLaneFor(mode: FreightMode): string {
  return LANES.find((lane) => lane.modes[mode])?.id ?? LANES[0].id;
}

export function QuoteEstimator() {
  const { addToast } = useToast();
  const [downloading, setDownloading] = useState(false);
  const [mode, setMode] = useState<FreightMode>("sea");
  const [laneId, setLaneId] = useState(() => firstLaneFor("sea"));
  const [cargoType, setCargoType] = useState<CargoType>("general");
  const [weightKg, setWeightKg] = useState("");
  const [volumeCbm, setVolumeCbm] = useState("");
  const [cargoValue, setCargoValue] = useState("");
  const [dutyBand, setDutyBand] = useState<DutyBand>(25);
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

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    // The rate model is pure data shipped with this bundle — computing locally
    // makes the estimate instant and immune to network failures entirely.
    const quantity = mode === "sea" ? Number(volumeCbm) : Number(weightKg);
    const outcome = estimateShipment({
      laneId,
      mode,
      cargoType,
      ...(mode === "sea" ? { volumeCbm: quantity } : { weightKg: quantity }),
      ...(cargoValue.trim() ? { cargoValueUsd: Number(cargoValue), dutyBand } : {}),
    });

    if ("error" in outcome) {
      setStatus("error");
      setErrorMessage(outcome.error.message);
      return;
    }
    setResult(outcome);
    setStatus("success");
  }

  async function handleDownload() {
    if (!result || downloading) return;
    setDownloading(true);
    try {
      const range = (line: { lowUsd: number; highUsd: number }) =>
        line.lowUsd === line.highUsd ? formatUsd(line.lowUsd) : `${formatUsd(line.lowUsd)} – ${formatUsd(line.highUsd)}`;
      await downloadPdf({
        title: "Freight Estimate",
        filename: `mcs-estimate-${result.lane.id}-${result.mode}`,
        referencePrefix: "EST",
        validityDays: 14,
        watermark: "INDICATIVE",
        signoff: true,
        sections: [
          {
            heading: "Shipment details",
            rows: [
              ["Destination", `${result.lane.label} (${result.lane.region})`],
              ["Mode", MODE_LABELS[result.mode]],
              ["Cargo type", CARGO_TYPE_LABELS[result.cargoType]],
              ["Transit time", `${result.transitDaysLow}–${result.transitDaysHigh} days`],
              ...(result.cargoValueUsd
                ? ([
                    ["Declared cargo value", formatUsd(result.cargoValueUsd)],
                    ["EAC duty band", `${result.dutyBand}%`],
                  ] as [string, string][])
                : []),
            ],
          },
          {
            heading: "Estimated charges",
            table: {
              head: ["Charge", "Estimate (USD)"],
              widths: [58],
              rows: [
                ...result.lines.map((line) => [line.label, range(line)]),
                ...(result.taxes ?? []).map((line) => [line.note ? `${line.label} (${line.note})` : line.label, range(line)]),
              ],
              total: [
                result.taxes ? "Estimated all-in total" : "Estimated freight & clearance total",
                `${formatUsd(result.totalLowUsd)} – ${formatUsd(result.totalHighUsd)}`,
              ],
            },
          },
          {
            note: result.taxes
              ? "Taxes are estimated for imports into mainland Tanzania using the selected EAC duty band, 18% VAT, 1.5% Railway Development Levy, and 0.6% customs processing fee on an approximated CIF value. The binding amounts come from the HS classification confirmed at clearance."
              : "Add a cargo value on the estimator to include duty, VAT, and levies for imports into Tanzania.",
          },
        ],
        disclaimer:
          "Indicative estimate generated on mechanisedcargo.com from ballpark lane rates — not a binding offer. Final pricing is confirmed by our team before booking.",
      });
    } catch (error) {
      console.error("Estimate PDF failed:", error);
      addToast({ variant: "error", message: "Couldn't generate the PDF. Check your connection and try again." });
    } finally {
      setDownloading(false);
    }
  }

  const mailBody = result
    ? `Hi, I'd like a firm quote for:\n\nMode: ${MODE_LABELS[result.mode]}\nDestination: ${result.lane.label}\nCargo type: ${CARGO_TYPE_LABELS[result.cargoType]}\nIndicative estimate: ${formatUsd(result.costLowUsd)}–${formatUsd(result.costHighUsd)}\n\n(Sent from the mechanisedcargo.com estimator)`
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

            <div className="grid grid-cols-1 gap-3.5 min-[480px]:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-[11px] leading-none font-bold tracking-[0.08em] text-mute">Cargo value (USD, optional)</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  placeholder="For duty & VAT estimate"
                  className="rounded-input border border-line bg-sunk px-3.5 py-[13px] text-[15px] leading-none font-medium text-ink transition-[border-color,box-shadow] duration-200 ease-lift focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none"
                  value={cargoValue}
                  onChange={(e) => setCargoValue(e.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-[11px] leading-none font-bold tracking-[0.08em] text-mute">Duty band (EAC tariff)</span>
                <select
                  className="rounded-input border border-line bg-sunk px-3.5 py-[13px] text-[15px] leading-none font-medium text-ink transition-[border-color,box-shadow] duration-200 ease-lift focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none disabled:opacity-50"
                  value={dutyBand}
                  onChange={(e) => setDutyBand(Number(e.target.value) as DutyBand)}
                  disabled={!cargoValue.trim()}
                  aria-label="EAC duty band"
                >
                  {DUTY_BANDS.map((band) => (
                    <option key={band.value} value={band.value}>
                      {band.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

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

            <Button type="submit" variant="primary">
              Get instant estimate
            </Button>
          </form>

          <div className="flex min-h-[160px] rounded-card-sm bg-wash p-5" aria-live="polite">
            {status === "idle" && (
              <p className="m-auto max-w-[220px] text-center text-[13.5px] leading-normal font-medium text-mute">Fill in the form — your estimate will appear here.</p>
            )}
            {status === "error" &&<p className="m-auto max-w-[260px] text-center text-sm leading-normal font-semibold text-redink">{errorMessage}</p>}
            {status === "success" && result && (
              <div className="flex w-full animate-[mcsIn_0.3s_backwards] flex-col gap-1.5">
                <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-redink">
                  {result.taxes ? "ESTIMATED ALL-IN COST" : "ESTIMATED FREIGHT & CLEARANCE"}
                </span>
                <span className="text-[length:clamp(28px,4vw,38px)] leading-none font-black tracking-[-0.03em]">
                  {formatUsd(result.totalLowUsd)}–{formatUsd(result.totalHighUsd)}
                </span>
                <span className="text-[13px] leading-[1.4] font-semibold text-mute">
                  {result.lane.label} · {MODE_LABELS[result.mode]} · {result.transitDaysLow}–{result.transitDaysHigh}{" "}
                  day transit
                </span>
                <div className="mt-2 flex flex-col gap-1 border-t border-line pt-2">
                  {result.lines.map((line) => (
                    <div key={line.id} className="flex justify-between gap-3 text-[12.5px] leading-[1.4] font-medium">
                      <span className="text-mute">{line.label}</span>
                      <span className="whitespace-nowrap font-bold">
                        {formatUsd(line.lowUsd)}–{formatUsd(line.highUsd)}
                      </span>
                    </div>
                  ))}
                  {result.taxes?.map((line) => (
                    <div key={line.id} className="flex justify-between gap-3 text-[12.5px] leading-[1.4] font-medium">
                      <span className="text-mute">{line.label}</span>
                      <span className="whitespace-nowrap font-bold">{formatUsd(line.lowUsd)}</span>
                    </div>
                  ))}
                  {!result.taxes && (
                    <p className="mt-1 text-[11.5px] leading-[1.4] font-medium text-mute">
                      Add a cargo value above to include duty, VAT, and levies for imports into Tanzania.
                    </p>
                  )}
                </div>
                <p className="mt-1 text-xs leading-[1.4] font-normal text-mute italic">Indicative only — confirmed by our team before booking.</p>
                <div className="mt-2.5 flex flex-wrap gap-3.5">
                  <button
                    type="button"
                    className="cursor-pointer text-[13.5px] leading-none font-bold text-redink underline underline-offset-[3px] disabled:opacity-50"
                    onClick={handleDownload}
                    disabled={downloading}
                  >
                    {downloading ? "Preparing PDF…" : "Download PDF ↓"}
                  </button>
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
