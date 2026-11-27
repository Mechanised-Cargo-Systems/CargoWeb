import type { CargoType, FreightMode } from "./freight";

// Indicative rate model — NOT a live rate feed. Numbers are deliberately
// conservative, round ballparks for a marketing-site "get a feel for it"
// tool; every result is labelled as an estimate and funnels to a human
// quote. Update LANES as real lane economics change — the math below never
// needs to change for a rate update, only this data.
interface LaneMode {
  baseFeeUsd: number;
  /** Per kg for air/road, per CBM for sea. */
  unitRateUsd: number;
  transitDaysLow: number;
  transitDaysHigh: number;
}

export interface Lane {
  id: string;
  label: string;
  region: string;
  modes: Partial<Record<FreightMode, LaneMode>>;
}

export const LANES: Lane[] = [
  {
    id: "mombasa",
    label: "Mombasa, Kenya",
    region: "East Africa",
    modes: {
      road: { baseFeeUsd: 220, unitRateUsd: 0.18, transitDaysLow: 1, transitDaysHigh: 2 },
      sea: { baseFeeUsd: 260, unitRateUsd: 45, transitDaysLow: 3, transitDaysHigh: 5 },
    },
  },
  {
    id: "nairobi",
    label: "Nairobi, Kenya",
    region: "East Africa",
    modes: {
      road: { baseFeeUsd: 260, unitRateUsd: 0.22, transitDaysLow: 2, transitDaysHigh: 3 },
      air: { baseFeeUsd: 140, unitRateUsd: 2.6, transitDaysLow: 1, transitDaysHigh: 2 },
    },
  },
  {
    id: "kampala",
    label: "Kampala, Uganda",
    region: "East Africa",
    modes: { road: { baseFeeUsd: 340, unitRateUsd: 0.26, transitDaysLow: 3, transitDaysHigh: 5 } },
  },
  {
    id: "kigali",
    label: "Kigali, Rwanda",
    region: "East Africa",
    modes: { road: { baseFeeUsd: 420, unitRateUsd: 0.3, transitDaysLow: 4, transitDaysHigh: 6 } },
  },
  {
    id: "bujumbura",
    label: "Bujumbura, Burundi",
    region: "East Africa",
    modes: { road: { baseFeeUsd: 460, unitRateUsd: 0.32, transitDaysLow: 5, transitDaysHigh: 7 } },
  },
  {
    id: "lusaka",
    label: "Lusaka, Zambia",
    region: "Southern Africa",
    modes: { road: { baseFeeUsd: 520, unitRateUsd: 0.34, transitDaysLow: 5, transitDaysHigh: 8 } },
  },
  {
    id: "lubumbashi",
    label: "Lubumbashi, DR Congo",
    region: "Southern Africa",
    modes: { road: { baseFeeUsd: 560, unitRateUsd: 0.36, transitDaysLow: 6, transitDaysHigh: 9 } },
  },
  {
    id: "durban",
    label: "Durban, South Africa",
    region: "Southern Africa",
    modes: { sea: { baseFeeUsd: 420, unitRateUsd: 95, transitDaysLow: 8, transitDaysHigh: 12 } },
  },
  {
    id: "dubai",
    label: "Dubai, UAE",
    region: "Middle East",
    modes: {
      sea: { baseFeeUsd: 480, unitRateUsd: 110, transitDaysLow: 11, transitDaysHigh: 15 },
      air: { baseFeeUsd: 180, unitRateUsd: 3.4, transitDaysLow: 2, transitDaysHigh: 3 },
    },
  },
  {
    id: "mumbai",
    label: "Mumbai, India",
    region: "South Asia",
    modes: {
      sea: { baseFeeUsd: 460, unitRateUsd: 105, transitDaysLow: 12, transitDaysHigh: 17 },
      air: { baseFeeUsd: 210, unitRateUsd: 3.9, transitDaysLow: 2, transitDaysHigh: 4 },
    },
  },
  {
    id: "guangzhou",
    label: "Guangzhou, China",
    region: "East Asia",
    modes: {
      sea: { baseFeeUsd: 620, unitRateUsd: 130, transitDaysLow: 24, transitDaysHigh: 32 },
      air: { baseFeeUsd: 320, unitRateUsd: 5.8, transitDaysLow: 3, transitDaysHigh: 5 },
    },
  },
  {
    id: "rotterdam",
    label: "Rotterdam, Netherlands",
    region: "Europe",
    modes: { sea: { baseFeeUsd: 680, unitRateUsd: 140, transitDaysLow: 26, transitDaysHigh: 36 } },
  },
];

const CARGO_MULTIPLIER: Record<CargoType, number> = {
  general: 1,
  personalEffects: 1.05,
  vehicle: 1.6,
  perishable: 1.35,
  hazardous: 1.5,
};

/**
 * EAC Common External Tariff duty bands. The user picks the band matching
 * their goods; the real rate always comes from the HS classification that
 * the clearing team confirms.
 */
export const DUTY_BANDS = [
  { value: 0, label: "Raw materials / capital goods — 0%" },
  { value: 10, label: "Intermediate goods — 10%" },
  { value: 25, label: "Finished goods — 25%" },
  { value: 35, label: "Sensitive items — 35%" },
] as const;

export type DutyBand = (typeof DUTY_BANDS)[number]["value"];

// Tanzania import-tax parameters (mainland). RDL has been reported at both
// 1.5% and 2% — we use 1.5% and label everything indicative; Zanzibar VAT is
// 15%. Sources: TRA tax guide, EAC CET schedule.
const VAT_RATE = 0.18;
const RDL_RATE = 0.015;
const CUSTOMS_PROCESSING_RATE = 0.006;
const WHARFAGE_RATE = 0.015;

/** Flat local-charge bands (USD) per mode: port/terminal handling and clearance agency. */
const LOCAL_CHARGES: Record<FreightMode, { handlingLow: number; handlingHigh: number }> = {
  sea: { handlingLow: 180, handlingHigh: 340 },
  air: { handlingLow: 90, handlingHigh: 190 },
  road: { handlingLow: 60, handlingHigh: 140 },
};

const CLEARANCE_FEE_LOW = 150;
const CLEARANCE_FEE_HIGH = 260;

export interface QuoteInput {
  laneId: string;
  mode: FreightMode;
  cargoType: CargoType;
  /** Required for air/road — chargeable weight in kg. */
  weightKg?: number;
  /** Required for sea — volume in cubic metres. */
  volumeCbm?: number;
  /** Optional CIF-ish cargo value in USD — unlocks the duty/VAT estimate. */
  cargoValueUsd?: number;
  /** EAC CET duty band, used only when cargoValueUsd is given. */
  dutyBand?: DutyBand;
}

export interface QuoteLine {
  id: string;
  label: string;
  lowUsd: number;
  highUsd: number;
  note?: string;
}

export interface QuoteResult {
  lane: { id: string; label: string; region: string };
  mode: FreightMode;
  cargoType: CargoType;
  /** Freight-only range (kept for backwards compatibility with existing UI). */
  costLowUsd: number;
  costHighUsd: number;
  transitDaysLow: number;
  transitDaysHigh: number;
  /** Itemised freight + local charges. */
  lines: QuoteLine[];
  /** Government taxes/levies — only when a cargo value was provided. */
  taxes: QuoteLine[] | null;
  dutyBand: DutyBand | null;
  cargoValueUsd: number | null;
  totalLowUsd: number;
  totalHighUsd: number;
}

export type QuoteError = { field: string; message: string };

export function estimateShipment(input: QuoteInput): QuoteResult | { error: QuoteError } {
  const lane = LANES.find((l) => l.id === input.laneId);
  if (!lane) return { error: { field: "laneId", message: "Pick a destination from the list." } };

  const laneMode = lane.modes[input.mode];
  if (!laneMode) {
    return { error: { field: "mode", message: `${lane.label} isn't served by that mode yet — try another.` } };
  }

  const quantity = input.mode === "sea" ? input.volumeCbm : input.weightKg;
  if (!quantity || quantity <= 0 || !Number.isFinite(quantity)) {
    return {
      error: {
        field: input.mode === "sea" ? "volumeCbm" : "weightKg",
        message: input.mode === "sea" ? "Enter a volume greater than 0." : "Enter a weight greater than 0.",
      },
    };
  }
  if (input.cargoValueUsd !== undefined && (!Number.isFinite(input.cargoValueUsd) || input.cargoValueUsd < 0)) {
    return { error: { field: "cargoValueUsd", message: "Enter a cargo value of 0 or more." } };
  }

  const cargoMultiplier = CARGO_MULTIPLIER[input.cargoType];
  const rawCost = (laneMode.baseFeeUsd + laneMode.unitRateUsd * quantity) * cargoMultiplier;
  const freightLow = Math.round(rawCost * 0.92);
  const freightHigh = Math.round(rawCost * 1.3);

  const local = LOCAL_CHARGES[input.mode];
  const lines: QuoteLine[] = [
    {
      id: "freight",
      label: `International ${input.mode} freight`,
      lowUsd: freightLow,
      highUsd: freightHigh,
    },
    {
      id: "handling",
      label: input.mode === "sea" ? "Port & terminal handling" : input.mode === "air" ? "Airport terminal handling" : "Border & terminal handling",
      lowUsd: local.handlingLow,
      highUsd: local.handlingHigh,
    },
    {
      id: "clearance",
      label: "Customs clearance & agency fee",
      lowUsd: CLEARANCE_FEE_LOW,
      highUsd: CLEARANCE_FEE_HIGH,
    },
  ];

  // Tax estimate — only meaningful with a declared cargo value. CIF is
  // approximated as cargo value + mid-range freight.
  const value = input.cargoValueUsd && input.cargoValueUsd > 0 ? input.cargoValueUsd : null;
  const dutyBand: DutyBand = input.dutyBand ?? 25;
  let taxes: QuoteLine[] | null = null;

  if (value !== null) {
    const cif = value + (freightLow + freightHigh) / 2;
    const duty = cif * (dutyBand / 100);
    const rdl = cif * RDL_RATE;
    const processing = cif * CUSTOMS_PROCESSING_RATE;
    const wharfage = input.mode === "sea" ? cif * WHARFAGE_RATE : 0;
    // VAT applies on CIF + duty + levies.
    const vat = (cif + duty + rdl) * VAT_RATE;
    const round = (n: number) => Math.round(n);

    taxes = [
      { id: "duty", label: `Import duty (${dutyBand}% of CIF)`, lowUsd: round(duty), highUsd: round(duty) },
      { id: "vat", label: "VAT (18% of CIF + duty + levies)", lowUsd: round(vat), highUsd: round(vat), note: "15% in Zanzibar" },
      { id: "rdl", label: "Railway Development Levy (1.5% of CIF)", lowUsd: round(rdl), highUsd: round(rdl) },
      { id: "processing", label: "Customs processing fee (0.6% of CIF)", lowUsd: round(processing), highUsd: round(processing) },
      ...(wharfage > 0
        ? [{ id: "wharfage", label: "Wharfage (1.5% of CIF)", lowUsd: round(wharfage), highUsd: round(wharfage) }]
        : []),
    ];
  }

  const sum = (items: QuoteLine[], key: "lowUsd" | "highUsd") => items.reduce((acc, item) => acc + item[key], 0);
  const totalLowUsd = sum(lines, "lowUsd") + (taxes ? sum(taxes, "lowUsd") : 0);
  const totalHighUsd = sum(lines, "highUsd") + (taxes ? sum(taxes, "highUsd") : 0);

  return {
    lane: { id: lane.id, label: lane.label, region: lane.region },
    mode: input.mode,
    cargoType: input.cargoType,
    costLowUsd: freightLow,
    costHighUsd: freightHigh,
    transitDaysLow: laneMode.transitDaysLow,
    transitDaysHigh: laneMode.transitDaysHigh,
    lines,
    taxes,
    dutyBand: value !== null ? dutyBand : null,
    cargoValueUsd: value,
    totalLowUsd,
    totalHighUsd,
  };
}
