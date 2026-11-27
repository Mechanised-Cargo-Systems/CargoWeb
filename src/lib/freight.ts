// Shared vocabulary for the quote estimator and documents checklist — kept
// separate from lib/utils.ts because that file imports Node's `fs`/`path`
// and must never be reachable from a "use client" component's bundle.

export const FREIGHT_MODES = ["sea", "air", "road"] as const;
export const CARGO_TYPES = ["general", "personalEffects", "vehicle", "perishable", "hazardous"] as const;
export const SHIPMENT_DIRECTIONS = ["import", "export"] as const;

export type FreightMode = (typeof FREIGHT_MODES)[number];
export type CargoType = (typeof CARGO_TYPES)[number];
export type ShipmentDirection = (typeof SHIPMENT_DIRECTIONS)[number];

export const MODE_LABELS: Record<FreightMode, string> = {
  sea: "Sea freight",
  air: "Air freight",
  road: "Road freight",
};

export const CARGO_TYPE_LABELS: Record<CargoType, string> = {
  general: "General cargo",
  personalEffects: "Personal effects",
  vehicle: "Vehicle",
  perishable: "Perishable goods",
  hazardous: "Hazardous / dangerous goods",
};

export const DIRECTION_LABELS: Record<ShipmentDirection, string> = {
  import: "Importing into Tanzania",
  export: "Exporting from Tanzania",
};

export const MODE_OPTIONS: { value: FreightMode; label: string }[] = [
  { value: "sea", label: "Sea" },
  { value: "air", label: "Air" },
  { value: "road", label: "Road" },
];

export const DIRECTION_OPTIONS: { value: ShipmentDirection; label: string }[] = [
  { value: "import", label: "Importing" },
  { value: "export", label: "Exporting" },
];

export function formatUsd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}
