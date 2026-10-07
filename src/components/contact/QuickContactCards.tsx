"use client";

import { useState } from "react";
import Link from "next/link";
import { company, bookCallUrl } from "@/content/site";

export function QuickContactCards() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(company.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable — no-op, button just stays unchanged.
    }
  };

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <button type="button" className="flex min-h-[150px] cursor-pointer flex-col justify-between gap-[22px] rounded-card border border-transparent p-[22px] text-left no-underline transition-transform duration-250 ease-lift hover:-translate-y-[3px] data-[tone=ink]:bg-ink data-[tone=ink]:text-bg data-[tone=red]:bg-red data-[tone=red]:text-white data-[tone=surface]:border-line data-[tone=surface]:bg-surface data-[tone=surface]:text-ink" data-tone="ink" onClick={handleCopy}>
        <span className="self-start rounded-pill px-2.5 py-1 text-[10.5px] leading-none font-bold tracking-[0.06em] data-[tone=outline]:border-2 data-[tone=outline]:border-white data-[tone=red]:bg-red data-[tone=red]:text-white data-[tone=wash]:bg-wash data-[tone=wash]:text-redink" data-tone="red">
          INSTANT · COPY
        </span>
        <span className="text-[19px] leading-[1.1] font-extrabold">{copied ? "Copied ✓" : "Email sea operations"}</span>
        <span className="font-mono text-xs leading-none font-medium break-all opacity-70">{company.email}</span>
      </button>

      <a href={bookCallUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-[150px] cursor-pointer flex-col justify-between gap-[22px] rounded-card border border-transparent p-[22px] text-left no-underline transition-transform duration-250 ease-lift hover:-translate-y-[3px] data-[tone=ink]:bg-ink data-[tone=ink]:text-bg data-[tone=red]:bg-red data-[tone=red]:text-white data-[tone=surface]:border-line data-[tone=surface]:bg-surface data-[tone=surface]:text-ink" data-tone="red">
        <span className="self-start rounded-pill px-2.5 py-1 text-[10.5px] leading-none font-bold tracking-[0.06em] data-[tone=outline]:border-2 data-[tone=outline]:border-white data-[tone=red]:bg-red data-[tone=red]:text-white data-[tone=wash]:bg-wash data-[tone=wash]:text-redink" data-tone="outline">
          SCHEDULE
        </span>
        <span className="flex items-end justify-between text-[22px]">
          <span className="text-[19px] leading-[1.1] font-extrabold">Book a call</span>
          <span aria-hidden="true">↗</span>
        </span>
      </a>

      <Link href="/quote" className="flex min-h-[150px] cursor-pointer flex-col justify-between gap-[22px] rounded-card border border-transparent p-[22px] text-left no-underline transition-transform duration-250 ease-lift hover:-translate-y-[3px] data-[tone=ink]:bg-ink data-[tone=ink]:text-bg data-[tone=red]:bg-red data-[tone=red]:text-white data-[tone=surface]:border-line data-[tone=surface]:bg-surface data-[tone=surface]:text-ink" data-tone="surface">
        <span className="self-start rounded-pill px-2.5 py-1 text-[10.5px] leading-none font-bold tracking-[0.06em] data-[tone=outline]:border-2 data-[tone=outline]:border-white data-[tone=red]:bg-red data-[tone=red]:text-white data-[tone=wash]:bg-wash data-[tone=wash]:text-redink" data-tone="wash">
          QUOTE
        </span>
        <span className="flex items-end justify-between text-[22px]">
          <span className="text-[19px] leading-[1.1] font-extrabold">Request a quote</span>
          <span aria-hidden="true">→</span>
        </span>
      </Link>
    </div>
  );
}
