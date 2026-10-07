"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Dialog } from "@/components/ui/Dialog";
import { IconButton } from "@/components/ui/IconButton";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";

export interface Award {
  src: string;
  year: string;
  title: string;
}

export function AwardsGallery({ awards }: { awards: Award[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const active = openIndex !== null ? awards[openIndex] : null;

  function step(delta: number) {
    setOpenIndex((current) => (current === null ? current : (current + delta + awards.length) % awards.length));
  }

  useEffect(() => {
    if (openIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openIndex]);

  return (
    <>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {awards.map((award, index) => (
          <button
            key={award.src}
            type="button"
            className="relative aspect-[16/9] cursor-pointer overflow-hidden rounded-[18px] border border-line bg-sunk text-left text-inherit [transition:transform_0.25s_cubic-bezier(0.25,0.1,0.25,1),border-color_0.2s_ease] hover:-translate-y-0.5 hover:border-red focus-visible:-translate-y-0.5 focus-visible:border-red"
            onClick={() => setOpenIndex(index)}
            aria-label={`View certificate: ${award.title}, ${award.year}`}
          >
            <Image
              src={award.src}
              alt={`${award.title}, ${award.year}`}
              fill
              sizes="(min-width: 640px) 33vw, 50vw"
              className="object-cover"
            />
            <span className="absolute inset-[auto_0_0_0] flex flex-col gap-0.5 bg-[linear-gradient(0deg,rgba(0,0,0,0.72),transparent)] px-2.5 py-2 font-mono text-[10px] leading-[1.3] font-medium text-white">
              <span className="font-bold tracking-[0.06em]">{award.year}</span>
              <span>{award.title}</span>
            </span>
          </button>
        ))}
      </div>

      <Dialog
        open={active !== null}
        onClose={() => setOpenIndex(null)}
        title={active ? `${active.year} · ${active.title}` : ""}
        size="l"
      >
        {active && (
          <>
            <div className="relative h-[min(70vh,720px)] w-full overflow-hidden rounded-card-sm bg-sunk">
              <Image
                src={active.src}
                alt={`${active.title}, ${active.year}`}
                fill
                sizes="(min-width: 900px) 900px, 96vw"
                className="object-contain"
                priority
              />
            </div>
            {awards.length > 1 && (
              <div className="flex items-center justify-center gap-4">
                <IconButton aria-label="Previous certificate" size="s" onClick={() => step(-1)}>
                  <ChevronLeftIcon size={16} />
                </IconButton>
                <span className="min-w-12 text-center font-mono text-[13px] leading-none font-semibold text-mute">
                  {(openIndex as number) + 1} / {awards.length}
                </span>
                <IconButton aria-label="Next certificate" size="s" onClick={() => step(1)}>
                  <ChevronRightIcon size={16} />
                </IconButton>
              </div>
            )}
          </>
        )}
      </Dialog>
    </>
  );
}
