"use client";

import { useState } from "react";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { formatShortDate } from "@/lib/formatDate";
import type { Container, ContainerEvent } from "@/types/Shipment";

function lastEvent(container: Container): ContainerEvent | null {
  if (!container.events || container.events.length === 0) return null;
  return [...container.events].sort((a, b) => {
    if (!a.date || !b.date) return 0;
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  })[0];
}

export function ContainersTable({ containers }: { containers: Container[] }) {
  const [view, setView] = useState<"table" | "detailed">("table");

  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 px-[22px] py-[18px]">
        <span className="text-[17px] leading-none font-extrabold">Containers ({containers.length})</span>
        <SegmentedTabs
          aria-label="Container view"
          value={view}
          onChange={setView}
          options={[
            { value: "table", label: "Table" },
            { value: "detailed", label: "Detailed" },
          ]}
        />
      </div>

      {view === "table" ? (
        <div className="min-w-full overflow-x-auto">
          <div className="grid min-w-[640px] grid-cols-[1.3fr_1fr_1.2fr_1.2fr_1.2fr] bg-sunk text-[11px] leading-none font-bold tracking-widest text-mute uppercase">
            {["Container N°", "Date", "Last Event", "Location", "Vessel"].map((heading) => (
              <span key={heading} className="py-[11px] pr-[22px] first:pl-[22px]">
                {heading}
              </span>
            ))}
          </div>
          {containers.map((container, index) => {
            const event = lastEvent(container);
            return (
              <div key={index} className="grid min-w-[640px] grid-cols-[1.3fr_1fr_1.2fr_1.2fr_1.2fr] border-t border-line text-sm leading-[1.3] font-medium">
                <div className="flex flex-col gap-[3px] py-4 pr-[22px] first:pl-[22px]">
                  <span className="font-mono text-sm leading-[1.3] font-semibold text-redink">{container.number ?? `Container ${index + 1}`}</span>
                  {container.sizeType && <span className="text-xs text-mute">{container.sizeType}</span>}
                </div>
                <div className="flex flex-col gap-[3px] py-4 pr-[22px] first:pl-[22px]">{event?.date ? formatShortDate(event.date) : "N/A"}</div>
                <div className="flex flex-col gap-[3px] py-4 pr-[22px] first:pl-[22px]">
                  <span>{event?.description ?? "N/A"}</span>
                </div>
                <div className="flex flex-col gap-[3px] py-4 pr-[22px] first:pl-[22px]">
                  <span>{event?.location?.name ?? "N/A"}</span>
                  {event?.location?.country && <span className="text-xs text-mute">{event.location.country}</span>}
                </div>
                <div className="flex flex-col gap-[3px] py-4 pr-[22px] first:pl-[22px]">
                  <span>{event?.vessel?.name ?? "N/A"}</span>
                  {event?.voyage && <span className="text-xs text-mute">Voyage {event.voyage}</span>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-4 px-[22px] py-[18px]">
          {containers.map((container, index) => (
            <div key={index} className="flex flex-col gap-2.5 rounded-card-sm bg-sunk p-[18px]">
              <span className="font-mono text-[15px] leading-none font-bold text-redink">{container.number ?? `Container ${index + 1}`}</span>
              <div className="flex flex-wrap gap-2">
                {container.isoCode && <span className="rounded-pill border border-line bg-surface px-2.5 py-1 text-[11px] leading-none font-semibold">{container.isoCode}</span>}
                {container.sizeType && <span className="rounded-pill border border-line bg-surface px-2.5 py-1 text-[11px] leading-none font-semibold">{container.sizeType}</span>}
                {container.status && <span className="rounded-pill border border-line bg-surface px-2.5 py-1 text-[11px] leading-none font-semibold">{container.status}</span>}
              </div>
              {container.events && container.events.length > 0 && (
                <div className="flex flex-col gap-2">
                  {container.events.map((event, i) => (
                    <div key={i} className="flex flex-col gap-0.5 rounded-[10px] bg-surface px-3 py-2.5">
                      <span className="text-[13px] leading-[1.3] font-bold">{event.description ?? "N/A"}</span>
                      <span className="text-xs leading-[1.3] font-normal text-mute">
                        {event.date ? formatShortDate(event.date) : "N/A"}
                        {event.location?.name ? ` · ${event.location.name}` : ""}
                        {event.vessel?.name ? ` · ${event.vessel.name}` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
