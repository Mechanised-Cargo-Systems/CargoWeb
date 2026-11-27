"use client";

import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import {
  CbmCalculator,
  ChargeableWeight,
  ContainerFit,
  IncotermsReference,
  HsCodeFinder,
  CurrencyConverter,
  LaneEstimatorTool,
  DutyEstimatorTool,
  DocumentChecklistTool,
  PdfMerge,
  type MarketsSnapshotForConverter,
} from "./calculators";

// Each tool's React element is prepared at build time instead of threading
// prop types through a generic — one tool happens to need the live markets
// snapshot (CurrencyConverter), the others ignore it. Keeps the registry
// a plain list of self-describing entries.
interface Tool {
  id: string;
  name: string;
  short: string;
  description: string;
  icon: string;
  render: (snapshot: MarketsSnapshotForConverter | null) => React.ReactElement;
}

const TOOLS: Tool[] = [
  { id: "cbm", name: "CBM Calculator", short: "CBM", description: "Volume from dimensions — picks the right container size.", icon: "📐", render: () => <CbmCalculator /> },
  { id: "chargeable", name: "Chargeable Weight", short: "Air", description: "Actual vs volumetric — what the airline actually bills.", icon: "✈️", render: () => <ChargeableWeight /> },
  { id: "container-fit", name: "Container Fit", short: "Pallets", description: "How many pallets fit a 20ft / 40ft / 40HC.", icon: "📦", render: () => <ContainerFit /> },
  { id: "incoterms", name: "Incoterms 2020", short: "Terms", description: "Who pays what, where risk transfers, per term.", icon: "⚖️", render: () => <IncotermsReference /> },
  { id: "hs", name: "HS Code Finder", short: "HS", description: "Starter catalogue with EAC CET duty bands.", icon: "🏷️", render: () => <HsCodeFinder /> },
  { id: "fx", name: "Currency Converter", short: "FX", description: "Convert using the live USD-base rates.", icon: "💱", render: (snap) => <CurrencyConverter snapshot={snap} /> },
  { id: "lane", name: "Lane Estimator", short: "Lane", description: "Indicative freight for a lane + mode + cargo.", icon: "🚢", render: () => <LaneEstimatorTool /> },
  { id: "duty", name: "Duty Estimator", short: "Taxes", description: "Tanzania import tax breakdown on a CIF basis.", icon: "🏛️", render: () => <DutyEstimatorTool /> },
  { id: "docs", name: "Document Checklist", short: "Docs", description: "Required + conditional docs per shipment combo.", icon: "📄", render: () => <DocumentChecklistTool /> },
  { id: "pdf", name: "PDF Merge", short: "PDF", description: "Combine shipping docs into one PDF, in-browser.", icon: "🗂️", render: () => <PdfMerge /> },
];

export function ToolsGrid({ marketsSnapshot }: { marketsSnapshot: MarketsSnapshotForConverter | null }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const active = TOOLS.find((t) => t.id === openId);

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 min-[900px]:grid-cols-3 min-[1200px]:grid-cols-4">
        {TOOLS.map((tool) => (
          <button
            key={tool.id}
            type="button"
            onClick={() => setOpenId(tool.id)}
            aria-haspopup="dialog"
            className="group flex cursor-pointer flex-col items-start gap-2 rounded-card border border-line bg-surface p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-red hover:shadow-[0_20px_40px_-25px_rgba(0,0,0,0.35)]"
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="inline-flex size-10 items-center justify-center rounded-pill bg-sunk text-[18px] transition-colors group-hover:bg-wash">
                <span aria-hidden="true">{tool.icon}</span>
              </span>
              <span className="rounded-pill bg-sunk px-2 py-1 font-mono text-[10px] leading-none font-bold tracking-[0.06em] text-mute">
                {tool.short}
              </span>
            </div>
            <span className="text-[14.5px] leading-tight font-extrabold text-ink">{tool.name}</span>
            <p className="text-[12.5px] leading-[1.45] font-normal text-mute">{tool.description}</p>
          </button>
        ))}
      </div>
      {active && (
        <Dialog open={true} onClose={() => setOpenId(null)} title={active.name} size="l">
          {active.render(marketsSnapshot)}
        </Dialog>
      )}
    </>
  );
}
