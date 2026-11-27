import type { CargoType, FreightMode, ShipmentDirection } from "./freight";

/**
 * Tanzania-specific shipment documentation matrix. Sources: TANCIS/TRA import
 * procedure guides, TBS PVoC programme documentation, TMDA permit guidance,
 * and TPHPA plant-health requirements. This is general guidance — the
 * assigned clearing agent always confirms the final list per consignment.
 */
export interface DocumentRequirement {
  id: string;
  name: string;
  description: string;
  /** Why it's conditional — shown as a small note under the item. */
  reason?: string;
}

const ALWAYS_BY_DIRECTION: Record<ShipmentDirection, DocumentRequirement[]> = {
  import: [
    {
      id: "invoice",
      name: "Commercial Invoice",
      description: "Signed invoice stating value, incoterms, and buyer/seller details.",
    },
    {
      id: "packing-list",
      name: "Packing List",
      description: "Itemised cargo breakdown that matches the invoice line for line.",
    },
    {
      id: "transport-doc",
      name: "Bill of Lading / Airway Bill",
      description: "The transport document issued by the carrier for this shipment.",
    },
    {
      id: "idf",
      name: "Import Declaration Form (TANCIS)",
      description:
        "Lodged electronically via TANCIS — ideally at least 7 days before the cargo arrives.",
    },
    {
      id: "tin",
      name: "Tax Identification Number (TIN)",
      description: "The importer's TRA-issued TIN certificate.",
    },
    {
      id: "agent-authorization",
      name: "Clearing Agent Authorization Letter",
      description: "Letter authorising your licensed clearing agent to act on your behalf in TANCIS.",
    },
  ],
  export: [
    {
      id: "invoice",
      name: "Commercial Invoice",
      description: "Signed invoice stating value, incoterms, and buyer/seller details.",
    },
    {
      id: "packing-list",
      name: "Packing List",
      description: "Itemised cargo breakdown that matches the invoice line for line.",
    },
    {
      id: "transport-doc",
      name: "Bill of Lading / Airway Bill",
      description: "The transport document issued by the carrier for this shipment.",
    },
    {
      id: "edf",
      name: "Export Declaration Form (TANCIS)",
      description: "Lodged via TANCIS before the cargo leaves Tanzania.",
    },
    {
      id: "tin",
      name: "Tax Identification Number (TIN)",
      description: "The exporter's TRA-issued TIN certificate.",
    },
    {
      id: "coo",
      name: "Certificate of Origin",
      description:
        "Issued by the Tanzania Chamber of Commerce (or as an EAC/SADC preferential certificate) for access abroad.",
    },
  ],
};

const CONDITIONAL_BY_DIRECTION: Record<ShipmentDirection, DocumentRequirement[]> = {
  import: [
    {
      id: "coc-pvoc",
      name: "Certificate of Conformity (TBS PVoC)",
      description:
        "Pre-shipment conformity certificate issued in the country of origin under the TBS PVoC programme. Per consignment, valid 3 months.",
      reason: "Required for regulated products on the TBS PVoC list (most consumer and construction goods).",
    },
    {
      id: "coo",
      name: "Certificate of Origin",
      description: "Supports preferential duty rates under regional trade agreements.",
      reason: "Needed when claiming EAC or SADC preferential tariffs.",
    },
    {
      id: "insurance",
      name: "Marine / Cargo Insurance Certificate",
      description: "Proof of cover for the voyage, used if a claim is ever needed.",
      reason: "Required when shipping on CIF terms.",
    },
    {
      id: "exemption",
      name: "Duty/VAT Exemption Documents",
      description: "Government exemption letter or investment-incentive certificate (e.g. TIC).",
      reason: "Only when the consignment qualifies for an exemption.",
    },
  ],
  export: [
    {
      id: "preferential-coo",
      name: "Preferential Certificate of Origin (EAC / SADC / EUR.1)",
      description: "The specific preferential form your buyer's customs authority accepts.",
      reason: "Needed when the buyer claims reduced duty under a trade agreement.",
    },
    {
      id: "insurance",
      name: "Marine / Cargo Insurance Certificate",
      description: "Proof of cover for the voyage, used if a claim is ever needed.",
      reason: "Required when shipping on CIF or CIP terms.",
    },
    {
      id: "export-permit",
      name: "Sector Export Permit",
      description: "Permit from the sector regulator (minerals, forestry, fisheries, antiques…).",
      reason: "Only for controlled export categories.",
    },
  ],
};

const MODE_CONDITIONAL: Partial<Record<FreightMode, DocumentRequirement[]>> = {
  road: [
    {
      id: "transit-bond",
      name: "Transit / Bond Documents",
      description: "Customs-bond paperwork for cargo moving through Tanzania under bond.",
      reason: "Needed for transit shipments bound for a landlocked neighbour.",
    },
  ],
  sea: [
    {
      id: "fumigation",
      name: "Fumigation Certificate",
      description: "ISPM-15 compliance certificate for wooden packaging.",
      reason: "Needed when cargo is packed on wooden pallets or in wooden crates.",
    },
  ],
};

/** Cargo-specific documents that are always needed, per direction. */
const CARGO_ALWAYS: Record<ShipmentDirection, Partial<Record<CargoType, DocumentRequirement[]>>> = {
  import: {
    vehicle: [
      {
        id: "logbook",
        name: "Vehicle Logbook / Export Certificate",
        description: "Proof of ownership and deregistration from the country of origin.",
      },
      {
        id: "roadworthiness",
        name: "Pre-Export Roadworthiness Inspection Certificate",
        description: "Used-vehicle inspection certificate issued at origin under the TBS inspection scheme.",
      },
    ],
    personalEffects: [
      {
        id: "passport",
        name: "Passport Copy & Residence/Work Permit",
        description: "Confirms eligibility for the personal-effects duty exemption.",
      },
      {
        id: "inventory",
        name: "Detailed Personal Inventory (Signed)",
        description: "Owner-signed list of used household and personal items.",
      },
    ],
    hazardous: [
      {
        id: "msds",
        name: "Material Safety Data Sheet (MSDS)",
        description: "Required for dangerous-goods classification and safe handling.",
      },
      {
        id: "dg-declaration",
        name: "Dangerous Goods Declaration",
        description: "Shipper's DG declaration under IMDG (sea) or IATA DGR (air).",
      },
    ],
  },
  export: {
    vehicle: [
      {
        id: "deregistration",
        name: "TRA Deregistration & Motor Vehicle Clearance",
        description: "Deregistration of the vehicle from the Tanzanian register before export.",
      },
      {
        id: "police-clearance",
        name: "Police Clearance Certificate",
        description: "Confirms the vehicle is free of theft reports and encumbrances.",
      },
    ],
    personalEffects: [
      {
        id: "inventory",
        name: "Detailed Personal Inventory (Signed)",
        description: "Owner-signed list of used household and personal items.",
      },
    ],
    hazardous: [
      {
        id: "msds",
        name: "Material Safety Data Sheet (MSDS)",
        description: "Required for dangerous-goods classification and safe handling.",
      },
      {
        id: "dg-declaration",
        name: "Dangerous Goods Declaration",
        description: "Shipper's DG declaration under IMDG (sea) or IATA DGR (air).",
      },
    ],
  },
};

/** Cargo-specific documents that depend on the goods, per direction. */
const CARGO_CONDITIONAL: Record<ShipmentDirection, Partial<Record<CargoType, DocumentRequirement[]>>> = {
  import: {
    perishable: [
      {
        id: "tmda-permit",
        name: "TMDA Import Permit",
        description: "Tanzania Medicines & Medical Devices Authority permit for food, drugs, and cosmetics.",
        reason: "Required for food products, medicines, and cosmetics.",
      },
      {
        id: "plant-permit",
        name: "Plant Import Permit + Phytosanitary Certificate (TPHPA)",
        description:
          "Import permit from the Tanzania Plant Health & Pesticides Authority, with a per-consignment phytosanitary certificate from origin.",
        reason: "Required for plants and plant products (fruit, vegetables, grain, seeds).",
      },
      {
        id: "radiation",
        name: "Radioactivity Analysis Certificate (TAEC)",
        description: "Tanzania Atomic Energy Commission clearance for foodstuffs.",
        reason: "Required for most imported food consignments.",
      },
    ],
    general: [
      {
        id: "tmda-permit",
        name: "TMDA Import Permit",
        description: "Tanzania Medicines & Medical Devices Authority permit for food, drugs, and cosmetics.",
        reason: "Only if the goods include food, medicines, medical devices, or cosmetics.",
      },
    ],
    hazardous: [
      {
        id: "gcla",
        name: "GCLA Chemical Import Permit",
        description: "Government Chemist Laboratory Authority registration and import permit for industrial chemicals.",
        reason: "Required for listed industrial and consumer chemicals.",
      },
    ],
  },
  export: {
    perishable: [
      {
        id: "phytosanitary-export",
        name: "Phytosanitary Certificate (TPHPA)",
        description: "Per-consignment plant-health certificate accepted by the destination country.",
        reason: "Required for plants and plant products.",
      },
      {
        id: "tmda-export",
        name: "TMDA Export Certificate / Health Certificate",
        description: "Certifies exported food products meet safety standards.",
        reason: "Required for food products; some destinations also ask for a TBS quality certificate.",
      },
    ],
    hazardous: [
      {
        id: "gcla-export",
        name: "GCLA Chemical Export Permit",
        description: "Government Chemist Laboratory Authority permit for exporting listed chemicals.",
        reason: "Required for listed industrial chemicals.",
      },
    ],
  },
};

export interface DocumentsInput {
  direction: ShipmentDirection;
  mode: FreightMode;
  cargoType: CargoType;
}

export interface DocumentsResult {
  required: DocumentRequirement[];
  conditional: DocumentRequirement[];
}

function dedupe(docs: DocumentRequirement[]): DocumentRequirement[] {
  const seen = new Set<string>();
  return docs.filter((doc) => (seen.has(doc.id) ? false : (seen.add(doc.id), true)));
}

export function getRequiredDocuments({ direction, mode, cargoType }: DocumentsInput): DocumentsResult {
  const required = dedupe([
    ...ALWAYS_BY_DIRECTION[direction],
    ...(CARGO_ALWAYS[direction][cargoType] ?? []),
  ]);
  const conditional = dedupe([
    ...CONDITIONAL_BY_DIRECTION[direction],
    ...(MODE_CONDITIONAL[mode] ?? []),
    ...(CARGO_CONDITIONAL[direction][cargoType] ?? []),
  ]).filter((doc) => !required.some((r) => r.id === doc.id));

  return { required, conditional };
}
