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

export interface QuoteInput {
  laneId: string;
  mode: FreightMode;
  cargoType: CargoType;
  /** Required for air/road — chargeable weight in kg. */
  weightKg?: number;
  /** Required for sea — volume in cubic metres. */
  volumeCbm?: number;
}

export interface QuoteResult {
  lane: { id: string; label: string; region: string };
  mode: FreightMode;
  cargoType: CargoType;
  costLowUsd: number;
  costHighUsd: number;
  transitDaysLow: number;
  transitDaysHigh: number;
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
  if (!quantity || quantity <= 0) {
    return {
      error: {
        field: input.mode === "sea" ? "volumeCbm" : "weightKg",
        message: input.mode === "sea" ? "Enter a volume greater than 0." : "Enter a weight greater than 0.",
      },
    };
  }

  const cargoMultiplier = CARGO_MULTIPLIER[input.cargoType];
  const rawCost = (laneMode.baseFeeUsd + laneMode.unitRateUsd * quantity) * cargoMultiplier;

  return {
    lane: { id: lane.id, label: lane.label, region: lane.region },
    mode: input.mode,
    cargoType: input.cargoType,
    costLowUsd: Math.round(rawCost * 0.92),
    costHighUsd: Math.round(rawCost * 1.3),
    transitDaysLow: laneMode.transitDaysLow,
    transitDaysHigh: laneMode.transitDaysHigh,
  };
}
