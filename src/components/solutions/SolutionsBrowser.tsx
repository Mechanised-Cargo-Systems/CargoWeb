"use client";

import { useState } from "react";
import { ServiceCard } from "./ServiceCard";

interface ServiceItem {
  slug: string;
  number: string;
  title: string;
  summary: string;
  tag: string;
}

const FILTERS = ["All", "Customs", "Road", "Consolidation"] as const;

export function SolutionsBrowser({ items }: { items: ServiceItem[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");

  const visible =
    filter === "All" ? items : items.filter((item) => item.tag.toUpperCase().includes(filter.toUpperCase()));

  return (
    <div className="flex flex-col gap-5">
      <div className="inline-flex flex-wrap gap-[3px] self-start rounded-2xl bg-sunk p-1" role="group" aria-label="Filter solutions by category">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            className="cursor-pointer rounded-xl px-[18px] py-2 text-[13px] leading-none font-bold text-mute data-[active=true]:bg-surface data-[active=true]:text-redink data-[active=true]:shadow-[0_1px_0_var(--line)]"
            data-active={f === filter}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 min-[700px]:grid-cols-2">
        {visible.map((item) => (
          <ServiceCard
            key={item.slug}
            slug={item.slug}
            number={item.number}
            title={item.title}
            summary={item.summary}
            tag={item.tag}
          />
        ))}
      </div>
    </div>
  );
}
