import { SectionHeader } from "@/components/ui/SectionHeader";

const FAQS = [
  {
    id: "quote",
    q: "How do I get a firm, bookable quote?",
    a: "Use the instant estimator above for a ballpark, then email our team with your shipment details — we'll confirm a firm rate and transit window within one business day.",
  },
  {
    id: "documents",
    q: "What documents do I need to clear customs?",
    a: "It depends on direction, mode, and cargo type. The checklist tool above builds the exact list for your shipment, covering TANCIS declarations, invoices, and any conditional paperwork.",
  },
  {
    id: "clearance-time",
    q: "How long does customs clearance usually take?",
    a: "Most compliant shipments with complete documentation clear within 1–3 working days of arrival at JNIA or the port. Missing paperwork or a physical inspection can extend that — our team flags risks before they cause delays.",
  },
  {
    id: "import-export",
    q: "Do you handle both imports and exports?",
    a: "Yes — full-spectrum air and ocean import/export, customs brokerage, break bulk, and long/short-haul haulage for all cargo types.",
  },
  {
    id: "coverage",
    q: "Which regions do you move cargo to or from?",
    a: "We're based at Dar es Salaam and JNIA, with regular lanes across East and Southern Africa and established freight corridors to the Middle East, South Asia, East Asia, and Europe.",
  },
  {
    id: "fair-usage",
    q: "What does \"fair usage\" on the tracking tool mean?",
    a: "Our shipment tracker calls a live third-party tracking API on every search. Fair usage just means searching for shipments you actually have an interest in, rather than scripting bulk lookups — that keeps the tool fast and free for every customer.",
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: { "@type": "Answer", text: item.a },
  })),
};

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-25 px-6 pt-10 pb-15 sm:px-[clamp(24px,5vw,56px)] sm:pt-10 sm:pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <div className="mx-auto max-w-[820px]">
        <SectionHeader eyebrow="FAQ" title="Questions, answered." size="sm" />
        <div className="flex flex-col gap-2.5">
          {FAQS.map((item) => (
            <details key={item.id} id={`faq-${item.id}`} className="group/item rounded-card-sm border border-line bg-surface px-5 py-1 target:border-red open:border-red">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-[18px] text-[15.5px] leading-[1.4] font-bold [&::-webkit-details-marker]:hidden">
                {item.q}
                <span className="relative size-3.5 flex-none before:absolute before:top-1/2 before:left-0 before:h-0.5 before:w-full before:-translate-y-1/2 before:rounded-xs before:bg-redink after:absolute after:top-0 after:left-1/2 after:h-full after:w-0.5 after:-translate-x-1/2 after:rounded-xs after:bg-redink after:transition-[transform,translate,scale,rotate,opacity] after:duration-200 after:ease-lift group-target/item:after:-translate-x-1/2 group-target/item:after:rotate-90 group-target/item:after:opacity-0 group-open/item:after:-translate-x-1/2 group-open/item:after:rotate-90 group-open/item:after:opacity-0" aria-hidden="true" />
              </summary>
              <p className="-mt-1 mb-[18px] max-w-[64ch] animate-[mcsIn_0.25s_backwards] text-[14.5px] leading-[1.6] font-normal text-mute group-target/item:block">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
