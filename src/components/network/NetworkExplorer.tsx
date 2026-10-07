"use client";

import { useState } from "react";
import { NetworkMap } from "./NetworkMap";
import { PLACES, type NetworkMode } from "./places";

const FILTERS: { value: NetworkMode; label: string }[] = [
  { value: "all", label: "All" },
  { value: "sea", label: "Sea" },
  { value: "air", label: "Air" },
  { value: "road", label: "Road" },
];

export function NetworkExplorer() {
  const [filter, setFilter] = useState<NetworkMode>("all");
  const [selectedId, setSelectedId] = useState(PLACES[1].id); // JNIA, matching the original spec's featured pin

  const visible = PLACES.filter((p) => filter === "all" || p.mode === filter || p.mode === "all");
  const selected = PLACES.find((p) => p.id === selectedId) ?? PLACES[0];

  return (
    <div className="grid grid-cols-1 gap-4 min-[900px]:grid-cols-[1.6fr_1fr]">
      <div className="relative min-h-[460px] overflow-hidden rounded-panel border border-line bg-surface">
        <NetworkMap places={PLACES} selectedId={selectedId} onSelect={setSelectedId} />
        <div className="pointer-events-none absolute bottom-[22px] left-[22px] flex w-[min(320px,calc(100%_-_44px))] flex-col gap-1.5 rounded-[22px] border border-line bg-navbg px-[18px] py-4 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.5)] backdrop-blur-[12px]">
          <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-redink">SELECTED</span>
          <span className="text-lg leading-[1.2] font-extrabold">{selected.name}</span>
          <span className="text-[13px] leading-[1.45] font-normal text-mute">{selected.description}</span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex gap-1 rounded-2xl bg-sunk p-1" role="group" aria-label="Filter by mode">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              className="flex-1 cursor-pointer rounded-xl py-[9px] text-center text-[13px] leading-none font-bold text-mute data-[active=true]:bg-surface data-[active=true]:text-redink"
              data-active={filter === f.value}
              onClick={() => setFilter(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {visible.map((p) => (
          <button
            key={p.id}
            type="button"
            className="flex cursor-pointer items-center gap-3.5 rounded-[22px] border border-line bg-surface px-[18px] py-4 text-left transition-transform duration-200 ease-[ease] hover:translate-x-[3px] data-[selected=true]:border-red"
            data-selected={p.id === selectedId}
            onClick={() => setSelectedId(p.id)}
          >
            <span className="flex size-10 flex-none items-center justify-center rounded-[14px] bg-sunk text-[13px] leading-none font-extrabold text-ink data-[selected=true]:bg-red data-[selected=true]:text-white" data-selected={p.id === selectedId}>
              {p.tag}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-base leading-[1.2] font-extrabold">{p.name}</span>
              <span className="text-[12.5px] leading-[1.3] font-normal text-mute">{p.sublabel}</span>
            </span>
            <span className="flex-none text-redink" aria-hidden="true">
              →
            </span>
          </button>
        ))}

        <div className="flex flex-col gap-1.5 rounded-[22px] bg-red p-[18px] text-white">
          <span className="text-[17px] leading-[1.2] font-extrabold">A World Freight Group Global Partner</span>
          <span className="text-[13.5px] leading-[1.4] font-normal opacity-90">Partners and agents worldwide.</span>
        </div>
      </div>
    </div>
  );
}
