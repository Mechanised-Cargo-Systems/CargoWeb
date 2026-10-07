import type { Metadata } from "next";
import { DocumentChecklistPanel } from "@/components/resources/DocumentChecklistPanel";
import { getRequiredDocuments } from "@/lib/documents";
import { buildMetadata } from "@/lib/seo";
import { company } from "@/content/site";

export const metadata: Metadata = buildMetadata({
  title: "Resources",
  description:
    "Get your paperwork right first — an instant document checklist, request forms by email, and a glossary of customs and freight terms like TESWS, Bill of Lading, and Incoterms.",
  path: "/resources",
  keywords: ["customs document checklist", "TESWS", "bill of lading", "incoterms glossary"],
  ogImage: { title: "Get Your Paperwork Right First.", tag: "RESOURCES" },
});

const DOWNLOADS = [
  "Customs clearance instruction form",
  "Cargo declaration template",
  "Transit and bond request form",
];

const GLOSSARY = [
  {
    term: "TESWS",
    body: "Tanzania Electronic Single Window System — the computerized customs clearance system. Mechanised is among Tanzania's top ten operators using it.",
  },
  { term: "Bill of Lading", body: "The carrier's receipt and title document for cargo shipped by sea." },
  {
    term: "Bond",
    body: "Goods moved under customs control, with duties and taxes postponed until they are cleared for consumption or re-export.",
  },
  { term: "Demurrage", body: "Charges applied when containers stay at the port beyond the agreed free time." },
  {
    term: "Incoterms",
    body: "Standard trade terms that set who handles transport, risk, and cost between buyer and seller.",
  },
];

export default function ResourcesPage() {
  const defaultDocuments = getRequiredDocuments({ direction: "import", mode: "sea", cargoType: "general" });

  return (
    <div className="mx-auto flex max-w-content flex-col gap-5 px-6 pt-[130px] pb-20 sm:px-[clamp(24px,5vw,56px)] sm:pt-[130px] sm:pb-[90px]">
      <div className="flex flex-col gap-3">
        <span className="self-start rounded-pill bg-wash px-2.5 py-[5px] text-[11px] leading-none font-bold tracking-[0.08em] text-redink">RESOURCES</span>
        <h1 className="text-[length:clamp(44px,6vw,60px)] leading-[0.98] font-black tracking-[-0.045em]">Get your paperwork right first.</h1>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 min-[900px]:grid-cols-[1.25fr_1fr]">
        <div className="flex min-w-0 flex-col gap-4">
          <span className="text-xl leading-[1.2] font-extrabold">Document checklist</span>
          <DocumentChecklistPanel initialResult={defaultDocuments} />
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-1.5 rounded-panel border border-line bg-surface p-[22px]">
            <span className="mb-1.5 text-lg leading-[1.2] font-extrabold">Forms and downloads</span>
            <div className="flex flex-col">
              {DOWNLOADS.map((d) => (
                <a
                  key={d}
                  href={`mailto:${company.email}?subject=${encodeURIComponent(`Request: ${d}`)}`}
                  className="flex items-center gap-3 border-t border-line py-3 text-ink no-underline"
                >
                  <span className="flex-none rounded-lg bg-wash px-2 py-1 font-mono text-[10.5px] leading-none font-bold text-redink">PDF</span>
                  <span className="flex-1 text-sm leading-[1.3] font-semibold">{d}</span>
                  <span className="flex size-[34px] flex-none items-center justify-center rounded-xl border border-line text-mute" aria-hidden="true">
                    ↓
                  </span>
                </a>
              ))}
            </div>
            <p className="mt-2.5 text-xs leading-[1.4] font-normal text-mute">Email us and we&apos;ll send the current version directly.</p>
          </div>

          <div className="flex flex-col gap-1.5 rounded-panel border border-line bg-surface p-[22px]">
            <span className="mb-1.5 text-lg leading-[1.2] font-extrabold">Glossary</span>
            <dl className="flex flex-col gap-3.5">
              {GLOSSARY.map((g) => (
                <div key={g.term} className="border-t border-line pt-3 first:border-t-0 first:pt-0">
                  <dt className="mb-[3px] text-[14.5px] leading-[1.3] font-bold text-redink">{g.term}</dt>
                  <dd className="text-[13.5px] leading-normal font-normal text-mute">{g.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
