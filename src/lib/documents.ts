import type { CargoType, FreightMode, ShipmentDirection } from "./freight";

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
      description: "Lodged electronically before arrival via Tanzania's customs system.",
    },
    {
      id: "tin",
      name: "Tax Identification Number (TIN)",
      description: "The importer's TRA-issued TIN certificate.",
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
      id: "edf",
      name: "Export Declaration Form (TANCIS)",
      description: "Lodged before the cargo leaves Tanzania.",
    },
    {
      id: "coo",
      name: "Certificate of Origin",
      description: "Issued by the Tanzania Chamber of Commerce for preferential access abroad.",
    },
  ],
};

const CONDITIONAL_BY_DIRECTION: Record<ShipmentDirection, DocumentRequirement[]> = {
  import: [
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
  ],
  export: [
    {
      id: "insurance",
      name: "Marine / Cargo Insurance Certificate",
      description: "Proof of cover for the voyage, used if a claim is ever needed.",
      reason: "Required when shipping on CIF or CIP terms.",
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

const CARGO_ALWAYS: Partial<Record<CargoType, DocumentRequirement[]>> = {
  vehicle: [
    {
      id: "logbook",
      name: "Vehicle Logbook / Export Certificate",
      description: "Proof of ownership and deregistration from the country of origin.",
    },
  ],
  personalEffects: [
    {
      id: "passport",
      name: "Passport Copy & Residence/Work Permit",
      description: "Confirms eligibility for the personal-effects duty exemption.",
    },
  ],
  hazardous: [
    {
      id: "msds",
      name: "Material Safety Data Sheet (MSDS)",
      description: "Required for dangerous-goods classification and safe handling.",
    },
  ],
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
  const required = dedupe([...ALWAYS_BY_DIRECTION[direction], ...(CARGO_ALWAYS[cargoType] ?? [])]);
  const conditional = dedupe([...CONDITIONAL_BY_DIRECTION[direction], ...(MODE_CONDITIONAL[mode] ?? [])]).filter(
    (doc) => !required.some((r) => r.id === doc.id),
  );

  return { required, conditional };
}
