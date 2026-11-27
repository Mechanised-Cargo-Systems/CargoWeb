/**
 * Incoterms® 2020 reference data. Grouped by mode: seven rules work for any
 * mode of transport, four are sea/inland-waterway only (where risk transfers
 * at the ship's rail or on-board). Each entry captures who moves and who
 * pays at each step — enough for a shipper to spot when a term doesn't
 * match what they actually need.
 */

export type IncotermMode = "any" | "sea";

export interface IncotermEntry {
  code: string;
  name: string;
  mode: IncotermMode;
  /** One-line summary used in the card. */
  summary: string;
  /** Who's responsible for which leg (seller = exporter, buyer = importer). */
  responsibilities: {
    export: "seller" | "buyer";
    mainCarriage: "seller" | "buyer";
    import: "seller" | "buyer";
    insurance: "seller" | "buyer" | "none";
  };
  /** Where risk transfers — short English. */
  riskTransfer: string;
  /** Common trap or best-use note. */
  note: string;
}

export const INCOTERMS: IncotermEntry[] = [
  {
    code: "EXW",
    name: "Ex Works",
    mode: "any",
    summary: "Buyer collects from the seller's premises; buyer handles everything from there.",
    responsibilities: { export: "buyer", mainCarriage: "buyer", import: "buyer", insurance: "none" },
    riskTransfer: "At the seller's named premises when goods are placed at the buyer's disposal.",
    note: "Looks cheap to a buyer but puts them on the hook for export clearance abroad — avoid if you don't have a presence in the origin country.",
  },
  {
    code: "FCA",
    name: "Free Carrier",
    mode: "any",
    summary: "Seller delivers to a carrier the buyer has named. Export cleared by seller.",
    responsibilities: { export: "seller", mainCarriage: "buyer", import: "buyer", insurance: "none" },
    riskTransfer: "When goods are handed to the first carrier at the named place.",
    note: "The preferred replacement for FOB in container shipments — FOB really only fits bulk/break-bulk.",
  },
  {
    code: "CPT",
    name: "Carriage Paid To",
    mode: "any",
    summary: "Seller pays the main carriage to the named destination; risk transfers earlier at first carrier.",
    responsibilities: { export: "seller", mainCarriage: "seller", import: "buyer", insurance: "none" },
    riskTransfer: "When goods are handed to the first carrier (not when they arrive).",
    note: "Buyer takes risk during a leg they're not paying for — insurance is their call.",
  },
  {
    code: "CIP",
    name: "Carriage and Insurance Paid To",
    mode: "any",
    summary: "Like CPT but seller also arranges all-risk cargo insurance for the buyer.",
    responsibilities: { export: "seller", mainCarriage: "seller", import: "buyer", insurance: "seller" },
    riskTransfer: "When goods are handed to the first carrier.",
    note: "Incoterms 2020 upgraded CIP's required insurance to ICC(A) — all-risk cover is now the default.",
  },
  {
    code: "DAP",
    name: "Delivered at Place",
    mode: "any",
    summary: "Seller delivers to the named place, ready for unloading. Buyer clears for import.",
    responsibilities: { export: "seller", mainCarriage: "seller", import: "buyer", insurance: "none" },
    riskTransfer: "When goods arrive at the named place, ready for unloading.",
    note: "Clean for FCL moves door-to-port or door-to-yard; buyer's TRA clearance applies.",
  },
  {
    code: "DPU",
    name: "Delivered at Place Unloaded",
    mode: "any",
    summary: "Seller delivers unloaded at the named place. Only Incoterm where seller unloads.",
    responsibilities: { export: "seller", mainCarriage: "seller", import: "buyer", insurance: "none" },
    riskTransfer: "After the seller has unloaded the goods at the named place.",
    note: "Only agree if the destination can actually be unloaded safely with equipment you control.",
  },
  {
    code: "DDP",
    name: "Delivered Duty Paid",
    mode: "any",
    summary: "Seller delivers to the named place with everything paid — including duty and VAT.",
    responsibilities: { export: "seller", mainCarriage: "seller", import: "seller", insurance: "none" },
    riskTransfer: "When goods arrive at the named destination, duty-paid, ready for unloading.",
    note: "Hardest term for exporters: they need a TRA TIN and a licensed clearing agent in Tanzania.",
  },
  // Sea & inland-waterway only
  {
    code: "FAS",
    name: "Free Alongside Ship",
    mode: "sea",
    summary: "Seller delivers goods alongside the named vessel at the named port of shipment.",
    responsibilities: { export: "seller", mainCarriage: "buyer", import: "buyer", insurance: "none" },
    riskTransfer: "When goods are placed alongside the vessel (quayside).",
    note: "For bulk only — pointless for containers.",
  },
  {
    code: "FOB",
    name: "Free On Board",
    mode: "sea",
    summary: "Seller loads goods on board the named vessel; buyer takes it from there.",
    responsibilities: { export: "seller", mainCarriage: "buyer", import: "buyer", insurance: "none" },
    riskTransfer: "When goods are on board the vessel at the named port of shipment.",
    note: "Widely (mis)used for containers — prefer FCA for anything in a container to match where the shipper actually loses control.",
  },
  {
    code: "CFR",
    name: "Cost and Freight",
    mode: "sea",
    summary: "Seller pays cost + freight to the destination port. Buyer takes risk from loading.",
    responsibilities: { export: "seller", mainCarriage: "seller", import: "buyer", insurance: "none" },
    riskTransfer: "When goods are on board the vessel at the port of shipment.",
    note: "Buyer typically arranges marine insurance since risk is theirs from loading.",
  },
  {
    code: "CIF",
    name: "Cost, Insurance and Freight",
    mode: "sea",
    summary: "Like CFR but seller also arranges marine insurance (minimum ICC(C) cover).",
    responsibilities: { export: "seller", mainCarriage: "seller", import: "buyer", insurance: "seller" },
    riskTransfer: "When goods are on board the vessel at the port of shipment.",
    note: "Buyers often top up the ICC(C) minimum with their own additional cover — read the certificate.",
  },
];
