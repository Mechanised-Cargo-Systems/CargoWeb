"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { INCOTERMS, type IncotermEntry } from "@/lib/data/incoterms";
import { HS_CODES, type HsCode } from "@/lib/data/hs-codes";
import {
  LANES,
  estimateShipment,
  DUTY_BANDS,
  type DutyBand,
  type QuoteResult,
} from "@/lib/quote";
import {
  CARGO_TYPE_LABELS,
  MODE_LABELS,
  DIRECTION_OPTIONS,
  MODE_OPTIONS,
  formatUsd,
  type CargoType,
  type FreightMode,
  type ShipmentDirection,
} from "@/lib/freight";
import { getRequiredDocuments, type DocumentsResult } from "@/lib/documents";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";

/**
 * All 10 Chunk-6 calculators in one file. Each is a self-contained client
 * component that renders inside a Dialog; none of them touch the network
 * except CurrencyConverter (which reads the cached Markets snapshot via a
 * prop fed by the server) and the three "promoted" tools whose heavy
 * lifting lives in @/lib/quote and @/lib/documents.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Shared primitives
// ─────────────────────────────────────────────────────────────────────────────

const FIELD =
  "rounded-input border border-line bg-sunk px-3.5 py-3 text-[14px] leading-none font-medium text-ink placeholder:text-mute focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none";

const LABEL = "text-[11px] leading-none font-bold tracking-[0.08em] text-mute";

function NumField({
  label,
  value,
  onChange,
  min = 0,
  step = "any",
  placeholder,
  suffix,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  min?: number;
  step?: string | number;
  placeholder?: string;
  suffix?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className={LABEL}>{label}</span>
      <div className="relative">
        <input
          type="number"
          inputMode="decimal"
          className={FIELD + " w-full pr-10"}
          value={value}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
          min={min}
          step={step}
          placeholder={placeholder}
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px] font-bold text-mute">
            {suffix}
          </span>
        )}
      </div>
    </label>
  );
}

function ResultCard({ children, tone = "ink" }: { children: React.ReactNode; tone?: "ink" | "red" }) {
  return (
    <div
      className={
        "rounded-card border border-line p-4 " +
        (tone === "red" ? "bg-wash text-redink" : "bg-sunk text-ink")
      }
    >
      {children}
    </div>
  );
}

const numOrZero = (s: string) => {
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

// ─────────────────────────────────────────────────────────────────────────────
// 1. CBM Calculator
// ─────────────────────────────────────────────────────────────────────────────

export function CbmCalculator() {
  const [l, setL] = useState("");
  const [w, setW] = useState("");
  const [h, setH] = useState("");
  const [qty, setQty] = useState("1");
  const [unit, setUnit] = useState<"cm" | "m">("cm");

  const divisor = unit === "cm" ? 1_000_000 : 1;
  const perUnit = (numOrZero(l) * numOrZero(w) * numOrZero(h)) / divisor;
  const total = perUnit * numOrZero(qty);

  const container =
    total <= 0 ? "" :
    total < 25 ? "Fits an LCL booking — most consolidators accept from ~0.5 CBM." :
    total < 33 ? "Fits a single 20ft container (~33 CBM usable)." :
    total < 67 ? "Fits a 40ft container (~67 CBM usable)." :
    total < 76 ? "Fits a 40ft High Cube (~76 CBM usable)." :
    `Needs multiple containers — ~${Math.ceil(total / 67)} × 40ft.`;

  return (
    <div className="flex flex-col gap-3 text-ink">
      <SegmentedTabs
        options={[{ value: "cm", label: "cm" }, { value: "m", label: "metres" }]}
        value={unit}
        onChange={setUnit}
        aria-label="Dimension unit"
      />
      <div className="grid grid-cols-3 gap-2.5">
        <NumField label="Length" value={l} onChange={setL} suffix={unit} />
        <NumField label="Width" value={w} onChange={setW} suffix={unit} />
        <NumField label="Height" value={h} onChange={setH} suffix={unit} />
      </div>
      <NumField label="Quantity" value={qty} onChange={setQty} min={1} step={1} />
      <ResultCard>
        <div className="flex items-baseline gap-2">
          <span className={LABEL}>TOTAL CBM</span>
        </div>
        <div className="mt-1 text-[32px] leading-none font-black tracking-[-0.03em]">
          {total.toFixed(3)}
        </div>
        <p className="mt-1 text-[12.5px] leading-[1.4] font-medium text-mute">
          {perUnit.toFixed(3)} CBM × {numOrZero(qty) || 0} units
        </p>
        {container && (
          <p className="mt-2 border-t border-line pt-2 text-[12.5px] leading-[1.4] font-semibold text-ink">
            {container}
          </p>
        )}
      </ResultCard>
      <p className="text-[11.5px] leading-[1.4] font-normal text-mute italic">
        Usable capacity assumes square-packed cargo — irregular shapes lose 10-20% to voids. For a bookable load,
        confirm with your forwarder.
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Chargeable Weight (air freight — IATA 6000 divisor)
// ─────────────────────────────────────────────────────────────────────────────

export function ChargeableWeight() {
  const [l, setL] = useState("");
  const [w, setW] = useState("");
  const [h, setH] = useState("");
  const [kg, setKg] = useState("");
  const [qty, setQty] = useState("1");

  // Volumetric weight (kg) = (L×W×H in cm) / 6000
  const vol = (numOrZero(l) * numOrZero(w) * numOrZero(h)) / 6000;
  const actual = numOrZero(kg);
  const perUnitChargeable = Math.max(vol, actual);
  const totalChargeable = perUnitChargeable * numOrZero(qty);
  const driver = vol > actual ? "volume" : "actual";

  return (
    <div className="flex flex-col gap-3 text-ink">
      <p className="text-[12.5px] leading-[1.4] font-normal text-mute">
        Air carriers charge on the <b>greater</b> of actual weight vs volumetric weight
        (<span className="font-mono">L × W × H ÷ 6000</span> with cm → kg).
      </p>
      <div className="grid grid-cols-3 gap-2.5">
        <NumField label="Length" value={l} onChange={setL} suffix="cm" />
        <NumField label="Width" value={w} onChange={setW} suffix="cm" />
        <NumField label="Height" value={h} onChange={setH} suffix="cm" />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <NumField label="Actual weight" value={kg} onChange={setKg} suffix="kg" />
        <NumField label="Quantity" value={qty} onChange={setQty} min={1} step={1} />
      </div>
      <ResultCard>
        <span className={LABEL}>CHARGEABLE WEIGHT · TOTAL</span>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-[32px] leading-none font-black tracking-[-0.03em]">{totalChargeable.toFixed(2)}</span>
          <span className="text-[13px] font-extrabold text-redink">kg</span>
        </div>
        {perUnitChargeable > 0 && (
          <p className="mt-1 text-[12.5px] font-medium text-mute">
            Per unit: {perUnitChargeable.toFixed(2)} kg · driven by <b>{driver}</b> weight
          </p>
        )}
        <div className="mt-2 grid grid-cols-2 gap-2 border-t border-line pt-2 text-[12px] font-medium text-mute">
          <span>Volumetric: <b className="text-ink">{vol.toFixed(2)}</b> kg</span>
          <span>Actual: <b className="text-ink">{actual.toFixed(2)}</b> kg</span>
        </div>
      </ResultCard>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Container Fit Planner
// ─────────────────────────────────────────────────────────────────────────────

const CONTAINERS = [
  { id: "20ft", label: '20ft dry', innerL: 589, innerW: 235, innerH: 239, payloadKg: 28_200 },
  { id: "40ft", label: '40ft dry', innerL: 1203, innerW: 235, innerH: 239, payloadKg: 26_700 },
  { id: "40hc", label: '40ft High Cube', innerL: 1203, innerW: 235, innerH: 269, payloadKg: 26_600 },
] as const;

export function ContainerFit() {
  const [cId, setCId] = useState<(typeof CONTAINERS)[number]["id"]>("40ft");
  const [pl, setPl] = useState("120"); // standard EUR pallet-ish defaults
  const [pw, setPw] = useState("100");
  const [ph, setPh] = useState("150");
  const [pkg, setPkg] = useState("800");

  const c = CONTAINERS.find((x) => x.id === cId)!;
  const palletL = numOrZero(pl);
  const palletW = numOrZero(pw);
  const palletH = numOrZero(ph);
  const palletKg = numOrZero(pkg);

  // Rough floor count: try both orientations, pick the better.
  const floorA = palletL > 0 && palletW > 0 ? Math.floor(c.innerL / palletL) * Math.floor(c.innerW / palletW) : 0;
  const floorB = palletL > 0 && palletW > 0 ? Math.floor(c.innerL / palletW) * Math.floor(c.innerW / palletL) : 0;
  const perLayer = Math.max(floorA, floorB);
  const layers = palletH > 0 ? Math.floor(c.innerH / palletH) : 0;
  const unitsByVolume = perLayer * layers;
  const unitsByWeight = palletKg > 0 ? Math.floor(c.payloadKg / palletKg) : Infinity;
  const units = Math.min(unitsByVolume, unitsByWeight);
  const bound = unitsByWeight < unitsByVolume ? "weight" : "volume";

  return (
    <div className="flex flex-col gap-3 text-ink">
      <SegmentedTabs
        options={CONTAINERS.map((x) => ({ value: x.id, label: x.label }))}
        value={cId}
        onChange={setCId}
        aria-label="Container type"
      />
      <p className="text-[11.5px] leading-[1.4] font-medium text-mute">
        Inner usable: {c.innerL} × {c.innerW} × {c.innerH} cm · max payload {c.payloadKg.toLocaleString()} kg
      </p>
      <div className="grid grid-cols-3 gap-2.5">
        <NumField label="Pallet L" value={pl} onChange={setPl} suffix="cm" />
        <NumField label="Pallet W" value={pw} onChange={setPw} suffix="cm" />
        <NumField label="Pallet H" value={ph} onChange={setPh} suffix="cm" />
      </div>
      <NumField label="Weight per pallet" value={pkg} onChange={setPkg} suffix="kg" />
      <ResultCard>
        <span className={LABEL}>FITS APPROX.</span>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-[32px] leading-none font-black tracking-[-0.03em]">{units === Infinity ? "—" : units}</span>
          <span className="text-[13px] font-extrabold text-redink">pallets</span>
        </div>
        {units < Infinity && units > 0 && (
          <p className="mt-1 text-[12.5px] font-medium text-mute">
            {perLayer} per floor layer × {layers} layer{layers === 1 ? "" : "s"} · {bound}-bound
          </p>
        )}
        <p className="mt-2 border-t border-line pt-2 text-[11.5px] leading-[1.4] font-normal text-mute italic">
          Simple orthogonal fit — doesn&apos;t account for pallet overhang, lashing, or stackability. Treat as ballpark.
        </p>
      </ResultCard>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Incoterms 2020 Reference
// ─────────────────────────────────────────────────────────────────────────────

export function IncotermsReference() {
  const [open, setOpen] = useState<string | null>("FCA");
  const current = INCOTERMS.find((i) => i.code === open) ?? null;

  const groups: Array<{ mode: IncotermEntry["mode"]; label: string; items: IncotermEntry[] }> = [
    { mode: "any", label: "Any mode of transport", items: INCOTERMS.filter((i) => i.mode === "any") },
    { mode: "sea", label: "Sea & inland-waterway only", items: INCOTERMS.filter((i) => i.mode === "sea") },
  ];

  return (
    <div className="flex flex-col gap-3 text-ink">
      {groups.map((g) => (
        <div key={g.mode} className="flex flex-col gap-1.5">
          <span className={LABEL}>{g.label.toUpperCase()}</span>
          <div className="flex flex-wrap gap-1.5">
            {g.items.map((i) => {
              const isOn = i.code === open;
              return (
                <button
                  key={i.code}
                  type="button"
                  onClick={() => setOpen(i.code)}
                  className={
                    "cursor-pointer rounded-pill border px-3 py-1.5 text-[12px] leading-none font-extrabold transition-colors " +
                    (isOn ? "border-red bg-red text-white" : "border-line bg-surface text-ink hover:border-red")
                  }
                >
                  {i.code}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {current && (
        <ResultCard>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[16px] leading-tight font-extrabold text-ink">{current.code} · {current.name}</span>
            <span className="rounded-pill bg-wash px-2 py-1 text-[10px] font-bold text-redink">
              {current.mode === "any" ? "Any mode" : "Sea / IW"}
            </span>
          </div>
          <p className="mt-2 text-[13px] leading-[1.5] font-normal text-mute">{current.summary}</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-[12px] leading-tight font-medium">
            <Row k="Export clearance" v={current.responsibilities.export} />
            <Row k="Main carriage" v={current.responsibilities.mainCarriage} />
            <Row k="Import clearance" v={current.responsibilities.import} />
            <Row k="Insurance" v={current.responsibilities.insurance === "none" ? "— (not required)" : current.responsibilities.insurance} />
          </div>
          <p className="mt-3 border-t border-line pt-2 text-[12px] leading-[1.4] font-semibold text-ink">
            Risk transfers: <span className="font-normal text-mute">{current.riskTransfer}</span>
          </p>
          <p className="mt-2 text-[11.5px] leading-[1.4] font-normal text-mute italic">{current.note}</p>
        </ResultCard>
      )}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-[10px] bg-surface px-2.5 py-1.5">
      <span className="text-mute">{k}</span>
      <span className="font-bold text-ink capitalize">{v}</span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. HS Code Finder (starter dataset, substring search)
// ─────────────────────────────────────────────────────────────────────────────

export function HsCodeFinder() {
  const [q, setQ] = useState("");

  const results: HsCode[] = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return HS_CODES.slice(0, 10);
    return HS_CODES.filter(
      (c) =>
        c.description.toLowerCase().includes(needle) ||
        c.chapter.toLowerCase().includes(needle) ||
        c.code.startsWith(needle),
    ).slice(0, 15);
  }, [q]);

  return (
    <div className="flex flex-col gap-3 text-ink">
      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>SEARCH BY DESCRIPTION OR CODE</span>
        <input
          type="search"
          className={FIELD + " w-full"}
          placeholder="e.g. cement, 8471, rice, solar"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoFocus
        />
      </label>
      <ul className="flex max-h-[360px] flex-col gap-2 overflow-y-auto">
        {results.length === 0 && (
          <p className="rounded-card bg-sunk p-4 text-[13px] text-mute">
            No matches in the starter dataset. The full WCO HS 2022 catalogue loads in a later chunk.
          </p>
        )}
        {results.map((r) => (
          <li key={r.code} className="flex items-center justify-between gap-3 rounded-[14px] bg-sunk px-3 py-2.5">
            <div className="flex min-w-0 flex-col">
              <span className="font-mono text-[13px] leading-tight font-extrabold text-ink">{r.code}</span>
              <span className="truncate text-[12px] leading-tight font-medium text-mute">{r.description}</span>
              <span className="text-[10.5px] leading-tight font-semibold text-mute">{r.chapter}</span>
            </div>
            <span className="shrink-0 rounded-pill bg-wash px-2.5 py-1 text-[11px] font-extrabold text-redink">
              {r.band}% EAC
            </span>
          </li>
        ))}
      </ul>
      <p className="text-[11px] leading-[1.4] font-normal text-mute italic">
        Starter dataset (~55 common codes). EAC CET bands are the typical published rate — confirm the exact rate
        against the current CET schedule, as sensitive-items and remission rules can shift it.
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. Currency Converter (uses server-fetched rates)
// ─────────────────────────────────────────────────────────────────────────────

export interface MarketsSnapshotForConverter {
  rates: { TZS: number; KES: number; EUR: number; CNY: number; ZAR: number; GBP: number };
}

const CURRENCIES = ["USD", "TZS", "EUR", "KES", "CNY", "ZAR", "GBP"] as const;

export function CurrencyConverter({ snapshot }: { snapshot: MarketsSnapshotForConverter | null }) {
  const [from, setFrom] = useState<(typeof CURRENCIES)[number]>("USD");
  const [to, setTo] = useState<(typeof CURRENCIES)[number]>("TZS");
  const [amount, setAmount] = useState("1");

  if (!snapshot) {
    return (
      <p className="text-[13px] font-medium text-mute">
        Live currency rates aren&apos;t available right now — the converter will unlock as soon as the Markets
        widget reconnects.
      </p>
    );
  }

  // Normalize to USD then to target. rates are "1 USD = X CURRENCY".
  const rates: Record<(typeof CURRENCIES)[number], number> = { USD: 1, ...snapshot.rates };
  const n = numOrZero(amount);
  const inUsd = n / (rates[from] || 1);
  const result = inUsd * (rates[to] || 1);

  return (
    <div className="flex flex-col gap-3 text-ink">
      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>FROM</span>
          <select className={FIELD} value={from} onChange={(e) => setFrom(e.target.value as (typeof CURRENCIES)[number])}>
            {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <button
          type="button"
          onClick={() => { setFrom(to); setTo(from); }}
          aria-label="Swap currencies"
          className="mb-1 inline-flex size-10 cursor-pointer items-center justify-center rounded-pill border border-line bg-surface font-bold text-ink hover:border-red hover:text-redink"
        >
          ⇄
        </button>
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>TO</span>
          <select className={FIELD} value={to} onChange={(e) => setTo(e.target.value as (typeof CURRENCIES)[number])}>
            {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
      </div>
      <NumField label="Amount" value={amount} onChange={setAmount} />
      <ResultCard>
        <span className={LABEL}>{amount || "0"} {from} =</span>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-[32px] leading-none font-black tracking-[-0.03em]">
            {result.toLocaleString(undefined, { maximumFractionDigits: to === "TZS" ? 0 : 2 })}
          </span>
          <span className="text-[13px] font-extrabold text-redink">{to}</span>
        </div>
      </ResultCard>
      <p className="text-[11px] leading-[1.4] font-normal text-mute italic">
        Reference rates (jsdelivr currency-api, refreshed hourly) — the TRA uses its own daily rate at declaration.
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. Lane Estimator (promoted — reuses estimateShipment from @/lib/quote)
// ─────────────────────────────────────────────────────────────────────────────

export function LaneEstimatorTool() {
  const [mode, setMode] = useState<FreightMode>("sea");
  const [laneId, setLaneId] = useState(() => LANES.find((l) => l.modes[mode])?.id ?? LANES[0].id);
  const [cargoType, setCargoType] = useState<CargoType>("general");
  const [qty, setQty] = useState("");

  const laneOptions = LANES.filter((l) => l.modes[mode]);
  const q = numOrZero(qty);
  const outcome = q > 0 ? estimateShipment({ laneId, mode, cargoType, ...(mode === "sea" ? { volumeCbm: q } : { weightKg: q }) }) : null;
  const result: QuoteResult | null = outcome && "lane" in outcome ? outcome : null;

  return (
    <div className="flex flex-col gap-3 text-ink">
      <SegmentedTabs
        options={MODE_OPTIONS}
        value={mode}
        onChange={(v) => {
          setMode(v);
          if (!LANES.find((l) => l.id === laneId)?.modes[v]) {
            setLaneId(LANES.find((l) => l.modes[v])?.id ?? LANES[0].id);
          }
        }}
        aria-label="Freight mode"
      />
      <div className="grid grid-cols-2 gap-2.5">
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>DESTINATION</span>
          <select className={FIELD} value={laneId} onChange={(e) => setLaneId(e.target.value)}>
            {laneOptions.map((lane) => <option key={lane.id} value={lane.id}>{lane.label}</option>)}
          </select>
        </label>
        <NumField
          label={mode === "sea" ? "Volume" : "Weight"}
          value={qty}
          onChange={setQty}
          suffix={mode === "sea" ? "CBM" : "kg"}
        />
      </div>
      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>CARGO TYPE</span>
        <select className={FIELD} value={cargoType} onChange={(e) => setCargoType(e.target.value as CargoType)}>
          {Object.entries(CARGO_TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      {result && (
        <ResultCard tone="red">
          <span className={LABEL + " text-redink"}>INDICATIVE FREIGHT</span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-[30px] leading-none font-black tracking-[-0.03em]">
              {formatUsd(result.costLowUsd)}–{formatUsd(result.costHighUsd)}
            </span>
          </div>
          <p className="mt-1 text-[12.5px] font-semibold text-redink">
            {result.lane.label} · {MODE_LABELS[result.mode]} · {result.transitDaysLow}–{result.transitDaysHigh} day transit
          </p>
        </ResultCard>
      )}
      {outcome && "error" in outcome && (
        <p className="rounded-card bg-wash p-3 text-[13px] font-semibold text-redink">{outcome.error.message}</p>
      )}
      <p className="text-[11px] leading-[1.4] font-normal text-mute italic">
        Freight only — handling, clearance, and Tanzania taxes are added by the full estimator on the home page.
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. Duty Estimator (promoted — uses estimateShipment with cargoValueUsd)
// ─────────────────────────────────────────────────────────────────────────────

export function DutyEstimatorTool() {
  const [value, setValue] = useState("");
  const [band, setBand] = useState<DutyBand>(25);
  const [mode, setMode] = useState<FreightMode>("sea");

  const v = numOrZero(value);
  // Reuse the full estimator on a nominal lane (Mombasa sea / 1 CBM) just so
  // we can read back the tax breakdown — the taxes don't depend on the lane.
  const outcome = v > 0 ? estimateShipment({
    laneId: "mombasa",
    mode,
    cargoType: "general",
    ...(mode === "sea" ? { volumeCbm: 1 } : { weightKg: 100 }),
    cargoValueUsd: v,
    dutyBand: band,
  }) : null;
  const result: QuoteResult | null = outcome && "lane" in outcome ? outcome : null;

  return (
    <div className="flex flex-col gap-3 text-ink">
      <p className="text-[12.5px] leading-[1.45] font-normal text-mute">
        Estimates Tanzania import taxes on a CIF basis: duty (EAC CET band) + VAT 18% + RDL 1.5% + customs
        processing 0.6% + wharfage 1.5% (sea only). Final amounts depend on the HS classification at clearance.
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        <NumField label="Cargo value" value={value} onChange={setValue} suffix="USD" />
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>MODE</span>
          <SegmentedTabs options={MODE_OPTIONS} value={mode} onChange={setMode} aria-label="Mode" />
        </label>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>EAC CET DUTY BAND</span>
        <select className={FIELD} value={band} onChange={(e) => setBand(Number(e.target.value) as DutyBand)}>
          {DUTY_BANDS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
        </select>
      </label>
      {result?.taxes && (
        <ResultCard>
          <div className="flex flex-col gap-1.5">
            {result.taxes.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 text-[12.5px]">
                <span className="text-mute">{t.label}</span>
                <span className="font-bold text-ink">{formatUsd(t.lowUsd)}</span>
              </div>
            ))}
            <div className="mt-1 flex items-center justify-between gap-3 border-t border-line pt-2 text-[14px] font-extrabold">
              <span>Tax total</span>
              <span className="text-redink">{formatUsd(result.taxes.reduce((a, t) => a + t.lowUsd, 0))}</span>
            </div>
          </div>
        </ResultCard>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. Document Checklist (promoted — uses getRequiredDocuments)
// ─────────────────────────────────────────────────────────────────────────────

export function DocumentChecklistTool() {
  const { addToast } = useToast();
  const [direction, setDirection] = useState<ShipmentDirection>("import");
  const [mode, setMode] = useState<FreightMode>("sea");
  const [cargoType, setCargoType] = useState<CargoType>("general");

  const result: DocumentsResult = useMemo(
    () => getRequiredDocuments({ direction, mode, cargoType }),
    [direction, mode, cargoType],
  );

  async function copyAll() {
    const lines = [...result.required, ...result.conditional].map((d) => `- ${d.name}`);
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      addToast({ variant: "success", message: "Checklist copied." });
    } catch {
      addToast({ variant: "error", message: "Couldn't copy — select the list manually." });
    }
  }

  return (
    <div className="flex flex-col gap-3 text-ink">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <span className={LABEL}>DIRECTION</span>
          <SegmentedTabs options={DIRECTION_OPTIONS} value={direction} onChange={setDirection} aria-label="Direction" />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className={LABEL}>MODE</span>
          <SegmentedTabs options={MODE_OPTIONS} value={mode} onChange={setMode} aria-label="Mode" />
        </div>
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>CARGO</span>
          <select className={FIELD} value={cargoType} onChange={(e) => setCargoType(e.target.value as CargoType)}>
            {Object.entries(CARGO_TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>
      <div className="flex flex-col gap-2.5">
        <span className={LABEL}>ALWAYS REQUIRED</span>
        <ul className="flex flex-col gap-2">
          {result.required.map((d) => (
            <li key={d.id} className="flex items-start gap-2 rounded-[12px] bg-sunk px-3 py-2">
              <span className="mt-1.5 size-2 flex-none rounded-pill bg-red" />
              <div>
                <span className="block text-[13px] leading-tight font-bold">{d.name}</span>
                <p className="mt-0.5 text-[11.5px] leading-[1.4] font-normal text-mute">{d.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      {result.conditional.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <span className={LABEL}>IF THEY APPLY</span>
          <ul className="flex flex-col gap-2">
            {result.conditional.map((d) => (
              <li key={d.id} className="flex items-start gap-2 rounded-[12px] bg-sunk px-3 py-2">
                <span className="mt-1.5 size-2 flex-none rounded-pill border-[1.5px] border-mute" />
                <div>
                  <span className="block text-[13px] leading-tight font-bold">{d.name}</span>
                  <p className="mt-0.5 text-[11.5px] leading-[1.4] font-normal text-mute">{d.description}</p>
                  {d.reason && <p className="mt-0.5 text-[11px] font-semibold text-redink">{d.reason}</p>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Button variant="secondary" onClick={copyAll} className="self-start">
        Copy checklist
      </Button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. PDF Merge (client-side, uses pdf-lib — lazy-imported on first click)
// ─────────────────────────────────────────────────────────────────────────────

export function PdfMerge() {
  const { addToast } = useToast();
  const [files, setFiles] = useState<File[]>([]);
  const [working, setWorking] = useState(false);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const incoming = Array.from(list).filter((f) => f.type === "application/pdf");
    setFiles((prev) => [...prev, ...incoming]);
  }

  async function merge() {
    if (files.length < 2) return;
    setWorking(true);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const merged = await PDFDocument.create();
      for (const file of files) {
        const bytes = await file.arrayBuffer();
        const src = await PDFDocument.load(bytes);
        const pages = await merged.copyPages(src, src.getPageIndices());
        pages.forEach((p) => merged.addPage(p));
      }
      const out = await merged.save();
      // pdf-lib returns Uint8Array; wrap into a Blob so downloads just work.
      const blob = new Blob([out as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `mcs-merged-${files.length}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      addToast({ variant: "success", message: `Merged ${files.length} PDFs.` });
    } catch (error) {
      console.error("[tools.pdfMerge]", error);
      addToast({ variant: "error", message: "Couldn't merge those PDFs — one may be encrypted or corrupt." });
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 text-ink">
      <p className="text-[12.5px] leading-[1.45] font-normal text-mute">
        Merge shipping documents into a single PDF — commercial invoice, packing list, BL, permits — ordered the
        way you add them. Everything runs in your browser; nothing is uploaded.
      </p>
      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-card border border-dashed border-line bg-sunk px-6 py-8 text-center transition-colors hover:border-red">
        <span className="text-[14px] leading-tight font-extrabold">Drop PDFs here, or click to pick</span>
        <span className="text-[12px] leading-tight font-normal text-mute">Accepts multiple files; PDF only.</span>
        <input
          type="file"
          accept="application/pdf"
          multiple
          className="hidden"
          onChange={(e) => addFiles(e.target.files)}
        />
      </label>
      {files.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {files.map((f, i) => (
            <li key={i} className="flex items-center justify-between gap-2 rounded-[12px] bg-sunk px-3 py-2">
              <span className="truncate text-[12.5px] font-semibold">{i + 1}. {f.name}</span>
              <span className="shrink-0 text-[11px] font-medium text-mute">{(f.size / 1024).toFixed(0)} KB</span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={merge} disabled={files.length < 2 || working}>
          {working ? "Merging…" : `Merge ${files.length || ""} PDFs`}
        </Button>
        {files.length > 0 && (
          <button
            type="button"
            onClick={() => setFiles([])}
            className="cursor-pointer text-[12.5px] font-bold text-redink underline underline-offset-[3px]"
          >
            Clear list
          </button>
        )}
      </div>
    </div>
  );
}
