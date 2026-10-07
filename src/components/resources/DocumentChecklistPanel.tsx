"use client";

import { useEffect, useRef, useState } from "react";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { CopyIcon, CheckIcon } from "@/components/icons";
import type { DocumentsResult } from "@/lib/documents";
import {
  CARGO_TYPE_LABELS,
  DIRECTION_OPTIONS,
  MODE_OPTIONS,
  type CargoType,
  type FreightMode,
  type ShipmentDirection,
} from "@/lib/freight";
import { company } from "@/content/site";

type Status = "idle" | "loading" | "success" | "error";

interface DocumentChecklistPanelProps {
  /**
   * Server-computed result for the default Import/Sea/General combination —
   * renders real checklist content into the initial HTML (crawlable, no JS
   * required) instead of an empty shell that only fills in client-side.
   */
  initialResult?: DocumentsResult;
}

export function DocumentChecklistPanel({ initialResult }: DocumentChecklistPanelProps) {
  const { addToast } = useToast();
  const [direction, setDirection] = useState<ShipmentDirection>("import");
  const [mode, setMode] = useState<FreightMode>("sea");
  const [cargoType, setCargoType] = useState<CargoType>("general");
  const [status, setStatus] = useState<Status>(initialResult ? "success" : "idle");
  const [result, setResult] = useState<DocumentsResult | null>(initialResult ?? null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // The initial fetch would just re-request what the server already rendered —
  // skip it once, so the first paint isn't replaced by an identical loading flash.
  const skipNextFetch = useRef(Boolean(initialResult));

  useEffect(() => {
    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }
    const controller = new AbortController();
    setStatus("loading");
    setErrorMessage(null);

    fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ direction, mode, cargoType }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error?.message ?? "Couldn't load the checklist.");
        setResult(data.result as DocumentsResult);
        setStatus("success");
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setStatus("error");
        setErrorMessage(err instanceof Error ? err.message : "Couldn't load the checklist.");
      });

    return () => controller.abort();
  }, [direction, mode, cargoType]);

  async function handleCopy() {
    if (!result) return;
    const lines = [...result.required, ...result.conditional].map((doc) => `- ${doc.name}`);
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      addToast({ variant: "success", message: "Checklist copied." });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      addToast({ variant: "error", message: "Couldn't copy — try selecting the list manually." });
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 rounded-panel border border-line bg-surface p-[clamp(20px,3vw,28px)] min-[800px]:grid-cols-[240px_1fr] min-[800px]:gap-8">
      <div className="flex flex-col gap-[18px]">
        <div className="flex flex-col gap-2">
          <span className="text-[11px] leading-none font-bold tracking-[0.08em] text-mute">Direction</span>
          <SegmentedTabs options={DIRECTION_OPTIONS} value={direction} onChange={setDirection} aria-label="Shipment direction" />
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-[11px] leading-none font-bold tracking-[0.08em] text-mute">Mode</span>
          <SegmentedTabs options={MODE_OPTIONS} value={mode} onChange={setMode} aria-label="Freight mode" />
        </div>
        <label className="flex flex-col gap-2">
          <span className="text-[11px] leading-none font-bold tracking-[0.08em] text-mute">Cargo type</span>
          <select
            className="rounded-input border border-line bg-sunk px-3.5 py-[13px] text-[15px] leading-none font-medium text-ink focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none"
            value={cargoType}
            onChange={(e) => setCargoType(e.target.value as CargoType)}
          >
            {Object.entries(CARGO_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex min-h-[200px] flex-col gap-5">
        {status === "loading" && (
          <div className="flex flex-col gap-3.5 pt-1">
            <Skeleton height="16px" width="70%" />
            <Skeleton height="16px" width="90%" />
            <Skeleton height="16px" width="55%" />
            <Skeleton height="16px" width="80%" />
          </div>
        )}
        {status === "error" && <p className="m-auto text-sm leading-normal font-semibold text-redink">{errorMessage}</p>}
        {status === "success" && result && (
          <>
            <div className="flex animate-[mcsIn_0.3s_backwards] flex-col gap-2.5">
              <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute">ALWAYS REQUIRED</span>
              <ul className="flex list-none flex-col gap-3">
                {result.required.map((doc) => (
                  <li key={doc.id} className="flex items-start gap-2.5">
                    <span className="mt-1.5 size-2 flex-none rounded-pill bg-red" aria-hidden="true" />
                    <div>
                      <span className="block text-[14.5px] leading-[1.3] font-bold">{doc.name}</span>
                      <p className="mt-0.5 text-[13px] leading-[1.45] font-normal text-mute">{doc.description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {result.conditional.length > 0 && (
              <div className="flex animate-[mcsIn_0.3s_backwards] flex-col gap-2.5">
                <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute">DEPENDS ON YOUR SHIPMENT</span>
                <ul className="flex list-none flex-col gap-3">
                  {result.conditional.map((doc) => (
                    <li key={doc.id} className="flex items-start gap-2.5" data-conditional="true">
                      <span className="mt-1.5 size-2 flex-none rounded-pill border-[1.5px] border-mute" aria-hidden="true" />
                      <div>
                        <span className="block text-[14.5px] leading-[1.3] font-bold">{doc.name}</span>
                        <p className="mt-0.5 text-[13px] leading-[1.45] font-normal text-mute">{doc.description}</p>
                        {doc.reason && <p className="mt-[3px] text-xs leading-[1.4] font-semibold text-redink">{doc.reason}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 border-t border-line pt-3.5">
              <button type="button" className="inline-flex cursor-pointer items-center gap-2 rounded-[14px] border border-line bg-sunk px-4 py-2.5 text-[13px] leading-none font-bold text-ink" onClick={handleCopy}>
                {copied ? (
                  <>
                    Copied <CheckIcon size={15} />
                  </>
                ) : (
                  <>
                    Copy checklist <CopyIcon size={15} />
                  </>
                )}
              </button>
              <a href={`mailto:${company.email}`} className="text-[13px] leading-none font-bold text-redink underline underline-offset-[3px]">
                Need help with one of these? Email us →
              </a>
            </div>
            <p className="text-xs leading-[1.4] font-normal text-mute italic">
              General guidance — your assigned clearing agent confirms the exact list for your consignment.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
