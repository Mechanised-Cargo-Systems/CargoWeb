"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { CopyIcon, CheckIcon } from "@/components/icons";
import { company } from "@/content/site";

const CHIPS = [
  { label: "Importing goods", slug: "import-export-customs-clearance", title: "Import & Export Customs Clearance" },
  { label: "Exporting goods", slug: "import-export-customs-clearance", title: "Import & Export Customs Clearance" },
  {
    label: "Many small consignments",
    slug: "deconsolidation-consolidation",
    title: "Deconsolidation & Consolidation Services",
  },
  {
    label: "Moving cargo by road",
    slug: "road-freight-services",
    title: "Reliable & Robust Road Freight Services",
  },
  {
    label: "Cargo crossing a border",
    slug: "transit-and-bond-truck-services",
    title: "Transit and Bond Truck Services",
  },
];

function MovingPicker() {
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const picked = pickedIndex !== null ? CHIPS[pickedIndex] : null;

  return (
    <Card tone="ink" padding="l" radius="sm" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[17px] leading-[1.2] font-extrabold text-white">What are you moving?</span>
        <span className="inline-flex items-center gap-[7px] self-start rounded-pill bg-white/14 px-2.5 py-[5px] text-[11px] leading-none font-bold tracking-[0.06em] text-white">
          <span className="size-2 rounded-pill bg-red" aria-hidden="true" />
          INSTANT
        </span>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="What are you moving?">
        {CHIPS.map((chip, index) => (
          <button
            key={chip.label}
            type="button"
            className="cursor-pointer rounded-[14px] border border-line bg-white/6 px-3.5 py-[9px] text-[13.5px] leading-none font-semibold text-white transition-[background,border-color] duration-200 ease-[ease] data-[selected=true]:border-red data-[selected=true]:bg-red"
            data-selected={index === pickedIndex}
            onClick={() => setPickedIndex(index)}
          >
            {chip.label}
          </button>
        ))}
      </div>
      {picked ? (
        <div className="flex animate-[mcsIn_0.3s_backwards] flex-wrap items-center justify-between gap-3 rounded-[18px] bg-white/8 px-[18px] py-4">
          <div>
            <span className="block text-[10.5px] leading-[1.4] font-bold tracking-[0.14em] text-[#f08a83]">BEST FIT</span>
            <span className="block text-[17px] leading-tight font-extrabold text-white">{picked.title}</span>
          </div>
          <Button href={`/solutions/${picked.slug}`} variant="primary">
            Open <span className="sr-only">{picked.title}</span> →
          </Button>
        </div>
      ) : (
        <p className="text-[13px] leading-normal font-normal text-white/65">Pick one and we&apos;ll point you to the right service.</p>
      )}
    </Card>
  );
}

const STATS = [
  { value: "1991", label: "Year established" },
  { value: "30+", label: "Years of operation" },
  { value: "Top 10", label: "TESWS computerized customs operators in Tanzania" },
  { value: "5", label: "Award years: 2008, 2009, 2010, 2012, 2013" },
];

function StatFlipper() {
  const [index, setIndex] = useState(0);
  const stat = STATS[index];

  return (
    <button
      type="button"
      className="flex min-h-[170px] cursor-pointer flex-col justify-between gap-3 rounded-card-sm bg-red p-5 text-left text-white transition-transform duration-250 ease-lift hover:-translate-y-[3px] hover:-rotate-[0.6deg]"
      onClick={() => setIndex((i) => (i + 1) % STATS.length)}
    >
      <span className="text-[10.5px] leading-none font-bold tracking-[0.12em]">
        TAP TO FLIP · {index + 1}/{STATS.length}
      </span>
      <span className="flex animate-[mcsIn_0.35s_backwards] flex-col gap-1" key={stat.value}>
        <span className="text-[length:clamp(40px,7vw,68px)] leading-[0.9] font-black tracking-tighter">{stat.value}</span>
        <span className="text-[13px] leading-[1.3] font-semibold">{stat.label}</span>
      </span>
    </button>
  );
}

const VALUES = [
  {
    id: "mission",
    label: "Mission",
    body: "Deliver fast, secure, and transparent cargo handling — supported by innovative technology, a skilled team, and a customer-first approach.",
  },
  {
    id: "vision",
    label: "Vision",
    body: "East Africa's most trusted, tech-driven logistics partner, enabling businesses to move goods across borders effortlessly.",
  },
  {
    id: "future",
    label: "Future",
    body: "Every consignment is a commitment. We treat it with the same care, urgency, and attention as if it were our own.",
  },
];

function ValuesTabs() {
  const [active, setActive] = useState(VALUES[0].id);
  const value = VALUES.find((v) => v.id === active) ?? VALUES[0];

  return (
    <Card padding="l" radius="sm" className="flex flex-col gap-3">
      <div className="flex gap-[3px] rounded-[14px] bg-sunk p-[3px]" role="tablist" aria-label="Company values">
        {VALUES.map((v) => (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={v.id === active}
            className="flex-1 cursor-pointer rounded-[11px] py-[7px] text-center text-xs leading-none font-bold text-mute data-[active=true]:bg-surface data-[active=true]:text-redink"
            data-active={v.id === active}
            onClick={() => setActive(v.id)}
          >
            {v.label}
          </button>
        ))}
      </div>
      <p className="animate-[mcsIn_0.35s_backwards] text-[13px] leading-normal font-normal text-mute" key={value.id}>
        {value.body}
      </p>
    </Card>
  );
}

const AWARD_YEARS = [
  { year: 2008, height: 46 },
  { year: 2009, height: 62 },
  { year: 2010, height: 78 },
  { year: 2012, height: 70 },
  { year: 2013, height: 96 },
];

function AwardsChart() {
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <Card padding="l" radius="sm" className="flex flex-col gap-3">
      <span className="text-[17px] leading-[1.2] font-extrabold">Recognised</span>
      <div className="flex h-[110px] items-end gap-2">
        {AWARD_YEARS.map((item) => (
          <span
            key={item.year}
            className="w-[26px] rounded-[9px] bg-wash2 transition-[height] duration-300 ease-spring hover:bg-red"
            style={{ height: hovered === item.year ? item.height + 14 : item.height }}
            onMouseEnter={() => setHovered(item.year)}
            onMouseLeave={() => setHovered(null)}
          />
        ))}
      </div>
      <p className="text-xs leading-[1.4] font-semibold text-mute">
        {hovered
          ? `${hovered} awards year.`
          : "Regional Winner Africa from the World Freight Group, and Tanzania Revenue Authority awards. Hover a year."}
      </p>
    </Card>
  );
}

function CopyEmailCard() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(company.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable (e.g. insecure context) — no-op, button just stays unchanged.
    }
  };

  return (
    <button type="button" className="flex min-h-[170px] cursor-pointer flex-col justify-between gap-5 rounded-card-sm border border-line bg-[#121110] p-[18px] text-left text-[#f6f5f4] transition-transform duration-250 ease-lift hover:-translate-y-[3px] hover:rotate-[0.8deg]" onClick={handleCopy}>
      <span className="inline-flex items-center gap-[7px] self-start rounded-pill bg-white/14 px-2.5 py-[5px] text-[11px] leading-none font-bold tracking-[0.06em] text-white">
        <span className="size-2 rounded-pill bg-red" aria-hidden="true" />
        INSTANT · COPY
      </span>
      <span className="inline-flex items-center gap-2 text-[17px] leading-[1.2] font-extrabold">
        {copied ? (
          <>
            Copied <CheckIcon size={16} />
          </>
        ) : (
          <>
            Email sea operations <CopyIcon size={16} />
          </>
        )}
      </span>
    </button>
  );
}

export function ExploreGrid() {
  return (
    <section id="explore" className="scroll-mt-25 px-6 py-15 sm:px-[clamp(24px,5vw,56px)] sm:py-20">
      <div className="mx-auto max-w-content">
        <SectionHeader eyebrow="POKE AROUND" title="Find out more, or get an answer now." size="sm">
          <div className="flex flex-wrap gap-5 text-[13px] leading-none font-medium text-mute">
            <span className="inline-flex items-center gap-2">
              <span className="size-2 rounded-pill bg-red" aria-hidden="true" /> Instant answer
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="size-2 rounded-pill border-[1.5px] border-mute" aria-hidden="true" /> Learn more
            </span>
          </div>
        </SectionHeader>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))]">
          <MovingPicker />
          <StatFlipper />
          <ValuesTabs />
          <AwardsChart />
          <CopyEmailCard />
        </div>
      </div>
    </section>
  );
}
