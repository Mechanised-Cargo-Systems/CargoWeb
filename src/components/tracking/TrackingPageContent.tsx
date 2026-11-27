"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { InputGroup } from "@/components/ui/InputGroup";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { Skeleton } from "@/components/ui/Skeleton";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import { ContainerIcon, RefreshIcon } from "@/components/icons";
import { AnimatedField } from "@/components/ui/AnimatedField";
import { ShipmentMetadataCard } from "./ShipmentMetadataCard";
import { RouteStepper } from "./RouteStepper";
import { ContainersTable } from "./ContainersTable";
import type { ApiResponse } from "@/types/Shipment";

function getErrorMessage(status: number, statusText: string, errorText: string): string {
  switch (status) {
    case 400:
      return "Bad Request: Please check the BL number format and try again";
    case 401:
    case 403:
      return "Access to the tracking service was denied. Please try again later";
    case 404:
      return "No shipment found for this Bill of Lading number";
    case 429:
      return "Rate limit exceeded. Please wait a moment and try again";
    case 500:
      return "Server error occurred. Please try again later";
    case 502:
      return "Bad Gateway: Service temporarily unavailable";
    case 503:
      return "Service unavailable. Please try again later";
    case 504:
      return "The tracking service took too long to respond. Please try again";
    default:
      return `API error (${status}): ${statusText || "Unknown error"}${errorText ? ` - ${errorText}` : ""}`;
  }
}

const RETRYABLE = new Set([429, 500, 502, 503, 504]);

export function TrackingPageContent() {
  const searchParams = useSearchParams();
  const [value, setValue] = useState("");
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canRetry, setCanRetry] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const { addToast } = useToast();

  const search = async (bl: string) => {
    const trimmed = bl.trim();
    if (!trimmed) {
      addToast({ variant: "error", message: "Please enter a Bill of Lading number." });
      return;
    }

    setLoading(true);
    setError(null);
    setCanRetry(false);

    try {
      const response = await fetch(`/api/tracking?shipmentNumber=${encodeURIComponent(trimmed)}`, {
        headers: { accept: "application/json" },
        // Hard client-side deadline so a hung request never leaves the page stuck on the skeleton.
        signal: AbortSignal.timeout(30_000),
      });

      if (!response.ok) {
        // Our API returns { error: "…" }; fall back to the generic status copy otherwise.
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? getErrorMessage(response.status, response.statusText, ""));
        setCanRetry(RETRYABLE.has(response.status));
        setData(null);
        return;
      }

      const json = (await response.json().catch(() => null)) as ApiResponse | null;
      if (!json) {
        setError("The tracking service returned an unreadable response. Please try again.");
        setCanRetry(true);
        setData(null);
        return;
      }
      setData(json);
      addToast({ variant: "success", message: "Shipment data loaded. Scroll down to view the details." });
    } catch (err) {
      console.error("Tracking request failed:", err);
      const timedOut = err instanceof DOMException && (err.name === "TimeoutError" || err.name === "AbortError");
      setError(timedOut ? "The search timed out. Check your connection and try again." : "Failed to fetch shipment data. Check your connection and try again.");
      setCanRetry(true);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const bl = searchParams.get("bl");
    if (bl) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setValue(bl);
      search(bl);
    }
    // Only run for the initial query param on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mx-auto flex max-w-content flex-col gap-5 px-6 pt-[110px] pb-20 sm:px-[clamp(24px,5vw,56px)] sm:pt-[110px] sm:pb-[90px]">
      <div className="relative grid gap-6 overflow-hidden rounded-panel border border-line bg-surface p-[clamp(24px,4vw,36px)] sm:grid-cols-[1fr_1.2fr] sm:items-center">
        <AnimatedField blob={false} />
        <div className="relative z-1 flex min-w-0 flex-col gap-2.5">
          <h1 className="text-[length:clamp(32px,5vw,48px)] leading-[0.98] font-black tracking-[-0.04em]">Where&apos;s my container?</h1>
          <p className="text-sm leading-[1.4] font-normal text-mute">
            Make sure to enter a valid Bill of Lading number.{" "}
            <button type="button" className="cursor-pointer font-bold text-redink underline underline-offset-2" onClick={() => setDialogOpen(true)}>
              Fair usage
            </button>
          </p>
        </div>
        <form
          className="relative z-1 min-w-0"
          onSubmit={(e) => {
            e.preventDefault();
            search(value);
          }}
        >
          <InputGroup
            id="tracking-input"
            mono
            placeholder="e.g. MAEU240855"
            aria-label="Bill of Lading number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            action={
              <Button type="submit" variant="primary" disabled={loading}>
                {loading ? "Searching…" : "Search →"}
              </Button>
            }
          />
        </form>
      </div>

      {loading && (
        <div className="flex animate-[mcsIn_0.3s_backwards] flex-col gap-3 rounded-card border border-line bg-surface p-7">
          <div className="h-1.5 overflow-hidden rounded-pill bg-sunk">
            <div className="h-full w-[38%] rounded-pill bg-red" />
          </div>
          <span className="text-[11px] leading-none font-bold tracking-[0.14em] text-mute">SEARCHING…</span>
          <Skeleton width="55%" height="18px" />
          <Skeleton width="85%" height="18px" />
          <Skeleton width="35%" height="18px" />
        </div>
      )}

      {!loading && error && (
        <div className="flex animate-[mcsIn_0.3s_backwards] flex-row flex-wrap items-center justify-between gap-4 rounded-card border border-red bg-wash p-7">
          <span className="block text-base leading-[1.2] font-extrabold text-redink">Request failed</span>
          <span className="block text-[13.5px] leading-[1.4] font-medium text-redink">{error}</span>
          {canRetry && (
            <IconButton aria-label="Retry search" variant="outline" onClick={() => search(value)}>
              <RefreshIcon size={18} />
            </IconButton>
          )}
        </div>
      )}

      {!loading && !error && !data && (
        <div className="flex animate-[mcsIn_0.3s_backwards] flex-col items-center gap-3 rounded-card border border-line bg-surface p-7 px-7 py-12 text-center">
          <span className="inline-flex size-14 items-center justify-center rounded-[18px] bg-wash text-redink" aria-hidden="true">
            <ContainerIcon size={28} />
          </span>
          <span className="text-[17px] leading-none font-extrabold">No tracking data available</span>
          <p className="max-w-[420px] text-sm leading-normal font-normal text-mute">Enter a Bill of Lading number to search for shipment information.</p>
        </div>
      )}

      {!loading && data && (
        <div className="flex flex-col gap-4">
          {data.metadata || (data.containers && data.containers.length > 0) ? (
            <>
              <div className="grid grid-cols-1 gap-4 min-[700px]:grid-cols-2">
                {data.metadata && <ShipmentMetadataCard metadata={data.metadata} />}
                {data.containers && data.containers.length > 0 && <RouteStepper containers={data.containers} />}
              </div>
              {data.containers && data.containers.length > 0 && <ContainersTable containers={data.containers} />}
            </>
          ) : (
            <div className="flex animate-[mcsIn_0.3s_backwards] flex-col items-center gap-3 rounded-card border border-line bg-surface p-7 px-7 py-12 text-center">
              <span className="text-[17px] leading-none font-extrabold">Not found</span>
              <p className="max-w-[420px] text-sm leading-normal font-normal text-mute">
                No shipment found for this Bill of Lading number. Check the number and try again.
              </p>
            </div>
          )}
        </div>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="Fair usage">
        <p className="my-3.5">
          This container shipment tracking system is provided &quot;as is&quot; for informational purposes only and
          is designed exclusively for tracking containerized cargo shipments. Tracking data is sourced from
          third-party APIs and may be delayed, incomplete, or subject to errors due to factors beyond our control.
          This service is not intended to replace official communication with your shipping carrier or freight
          forwarder.
        </p>
        <Button variant="secondary" onClick={() => setDialogOpen(false)}>
          Understood
        </Button>
      </Dialog>
    </div>
  );
}
