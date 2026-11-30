"use client";

import { useState, type FormEvent } from "react";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import { Button } from "@/components/ui/Button";
import { DIRECTION_OPTIONS, MODE_OPTIONS, type FreightMode, type ShipmentDirection } from "@/lib/freight";
import { postJson, ApiError } from "@/lib/fetchJson";
import { company } from "@/content/site";
import { downloadPdf } from "@/lib/pdf";

export interface QuoteService {
  slug: string;
  title: string;
}

const LOAD_TYPES = ["20ft", "40ft", "40HC", "Less than container", "Not sure"];
const STEP_TITLES = ["Route and cargo", "Service", "Contact", "Review"] as const;

type Status = "idle" | "submitting" | "sent" | "error";

export function QuoteWizard({ services }: { services: QuoteService[] }) {
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState<ShipmentDirection>("import");
  const [mode, setMode] = useState<FreightMode>("sea");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [loadType, setLoadType] = useState("40ft");
  const [serviceSlug, setServiceSlug] = useState(services[0]?.slug ?? "");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const service = services.find((s) => s.slug === serviceSlug) ?? services[0];

  const summary = [
    { k: "Service", v: service?.title ?? "—" },
    { k: "Direction", v: `${DIRECTION_OPTIONS.find((d) => d.value === direction)?.label} · ${MODE_OPTIONS.find((m) => m.value === mode)?.label}` },
    { k: "From", v: origin || "—" },
    { k: "To", v: destination || "—" },
    { k: "Load", v: loadType },
    { k: "Contact", v: name || "—" },
  ];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    setErrorMessage(null);
    try {
      await postJson(
        "/api/quote-request",
        { direction, mode, serviceTitle: service?.title, origin, destination, loadType, name, email },
        { fallbackError: "Couldn't send the request." },
      );
      setStatus("sent");
    } catch (error) {
      setStatus("error");
      setErrorMessage(error instanceof ApiError ? error.message : "Couldn't send the request. Try again.");
    }
  }

  async function handleDownload() {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadPdf({
        title: "Quote Request Summary",
        filename: "mcs-quote-request",
        referencePrefix: "REQ",
        signoff: true,
        sections: [
          { heading: "Your request", rows: summary.map((row) => [row.k, row.v] as [string, string]) },
          { note: "Our team replies by email, typically within one business day." },
        ],
        disclaimer: `Quote request submitted on mechanisedcargo.com. Reference it when following up with ${company.email}.`,
      });
    } catch (error) {
      console.error("Quote request PDF failed:", error);
    } finally {
      setDownloading(false);
    }
  }

  function reset() {
    setStatus("idle");
    setStep(1);
    setOrigin("");
    setDestination("");
    setName("");
    setEmail("");
  }

  if (status === "sent") {
    return (
      <div className="flex animate-[mcsIn_0.4s_backwards] flex-col items-start gap-3.5 rounded-panel bg-red p-[clamp(28px,5vw,48px)] text-white">
        <span className="text-[length:clamp(32px,5vw,56px)] leading-none font-black tracking-[-0.04em]">Request sent ✓</span>
        <p className="max-w-[560px] text-[17px] leading-normal font-normal">
          Thanks — we&apos;ve emailed your request to our team, and a confirmation to {email}. We typically reply
          within one business day.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button variant="inverse" onClick={handleDownload} disabled={downloading}>
            {downloading ? "Preparing PDF…" : "Download summary (PDF)"}
          </Button>
          <Button variant="inverse" onClick={reset}>
            Start another
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEP_TITLES.map((title, i) => {
          const n = i + 1;
          const on = step === n;
          const done = n < step;
          return (
            <button
              key={title}
              type="button"
              className="flex cursor-pointer items-center gap-3 rounded-[18px] border border-line bg-surface px-4 py-3.5 text-left text-ink data-[on=true]:bg-wash2 data-[on=true]:text-redink"
              data-on={on}
              onClick={() => setStep(n)}
            >
              <span className="flex size-7 flex-none items-center justify-center rounded-[10px] bg-sunk text-[13px] leading-none font-extrabold text-mute data-[done=true]:bg-ink data-[done=true]:text-bg data-[on=true]:bg-red data-[on=true]:text-white" data-on={on} data-done={done}>
                {done ? "✓" : n}
              </span>
              <span className="text-sm leading-none font-bold">{title}</span>
            </button>
          );
        })}
      </div>

      <form className="grid grid-cols-1 items-start gap-5 min-[900px]:grid-cols-[1fr_320px]" onSubmit={handleSubmit}>
        <div className="flex flex-col gap-6 rounded-panel border border-line bg-surface p-[clamp(20px,3vw,32px)]">
          {step === 1 && (
            <div className="flex animate-[mcsIn_0.25s_backwards] flex-col gap-[18px]">
              <span className="text-xl leading-[1.2] font-extrabold">Route and cargo</span>
              <div className="grid grid-cols-1 gap-4 min-[560px]:grid-cols-2">
                <label className="flex flex-col gap-2">
                  <span className="text-[13px] leading-none font-semibold">Direction</span>
                  <SegmentedTabs options={DIRECTION_OPTIONS} value={direction} onChange={setDirection} aria-label="Direction" />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-[13px] leading-none font-semibold">Mode</span>
                  <SegmentedTabs options={MODE_OPTIONS} value={mode} onChange={setMode} aria-label="Mode" />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-[13px] leading-none font-semibold">Origin</span>
                  <input
                    className="rounded-input border border-line bg-sunk px-4 py-3.5 text-[15px] leading-none font-medium text-ink placeholder:text-mute focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none"
                    placeholder="City or port"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-[13px] leading-none font-semibold">Destination</span>
                  <input
                    className="rounded-input border border-line bg-sunk px-4 py-3.5 text-[15px] leading-none font-medium text-ink placeholder:text-mute focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none"
                    placeholder="City or port"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                  />
                </label>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-[13px] leading-none font-semibold">Container / load</span>
                <div className="flex flex-wrap gap-2">
                  {LOAD_TYPES.map((l) => (
                    <button
                      key={l}
                      type="button"
                      className="cursor-pointer rounded-[14px] border border-line bg-bg px-3.5 py-[9px] text-sm leading-none font-semibold text-ink data-[selected=true]:border-red data-[selected=true]:bg-red data-[selected=true]:text-white"
                      data-selected={loadType === l}
                      onClick={() => setLoadType(l)}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="flex animate-[mcsIn_0.25s_backwards] flex-col gap-[18px]">
              <span className="text-xl leading-[1.2] font-extrabold">Which service do you need?</span>
              <div className="grid grid-cols-1 gap-2.5 min-[560px]:grid-cols-2">
                {services.map((s) => (
                  <button
                    key={s.slug}
                    type="button"
                    className="flex cursor-pointer items-center gap-3 rounded-[20px] border border-line bg-bg p-4 text-left text-sm leading-tight font-bold text-ink data-[selected=true]:border-red data-[selected=true]:bg-wash"
                    data-selected={s.slug === serviceSlug}
                    onClick={() => setServiceSlug(s.slug)}
                  >
                    <span className="box-border size-5 flex-none rounded-pill border-2 border-mute data-[selected=true]:border-red data-[selected=true]:bg-red data-[selected=true]:shadow-[inset_0_0_0_3px_var(--surface)]" data-selected={s.slug === serviceSlug} />
                    {s.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="flex animate-[mcsIn_0.25s_backwards] flex-col gap-[18px]">
              <span className="text-xl leading-[1.2] font-extrabold">Who should we reply to?</span>
              <label className="flex flex-col gap-2">
                <span className="text-[13px] leading-none font-semibold">Name</span>
                <input
                  className="rounded-input border border-line bg-sunk px-4 py-3.5 text-[15px] leading-none font-medium text-ink placeholder:text-mute focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none"
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </label>
              <label className="flex flex-col gap-2">
                <span className="text-[13px] leading-none font-semibold">Email</span>
                <input
                  type="email"
                  className="rounded-input border border-line bg-sunk px-4 py-3.5 text-[15px] leading-none font-medium text-ink placeholder:text-mute focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
            </div>
          )}

          {step === 4 && (
            <div className="flex animate-[mcsIn_0.25s_backwards] flex-col gap-[18px]">
              <span className="text-xl leading-[1.2] font-extrabold">Review your request</span>
              {summary.map((row) => (
                <div key={row.k} className="flex justify-between gap-3 rounded-[14px] bg-sunk px-4 py-3 text-sm leading-[1.4] font-medium">
                  <span className="text-mute">{row.k}</span>
                  <span className="text-right font-bold">{row.v}</span>
                </div>
              ))}
              {status === "error" && errorMessage && (
                <p className="rounded-[14px] bg-wash px-4 py-[11px] text-[13px] leading-[1.3] font-semibold text-redink">
                  {errorMessage}{" "}
                  {/* Never strand the user: the whole summary survives into their mail client. */}
                  <a
                    className="underline underline-offset-2"
                    href={`mailto:${company.email}?subject=${encodeURIComponent(`Quote request: ${service?.title ?? ""}`)}&body=${encodeURIComponent(summary.map((row) => `${row.k}: ${row.v}`).join("\n"))}`}
                  >
                    Or email us directly →
                  </a>
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-between">
            <button
              type="button"
              className="cursor-pointer rounded-2xl border border-line px-5 py-3.5 text-sm leading-none font-bold text-ink disabled:cursor-not-allowed disabled:opacity-35"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              ← Back
            </button>
            {step < 4 ? (
              <Button type="button" variant="primary" onClick={() => setStep((s) => Math.min(4, s + 1))}>
                Continue →
              </Button>
            ) : (
              <Button type="submit" variant="primary" disabled={status === "submitting" || !name || !email}>
                {status === "submitting" ? "Sending…" : "Send request →"}
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3.5 rounded-panel bg-ink p-[26px] text-bg">
          <span className="self-start rounded-pill bg-red px-2.5 py-1 text-[10.5px] leading-none font-bold tracking-[0.06em] text-white">LIVE SUMMARY</span>
          {summary.map((row) => (
            <div key={row.k} className="flex justify-between gap-3 border-t border-[rgba(128,124,120,0.4)] pt-3 text-sm leading-[1.3] font-medium">
              <span className="opacity-60">{row.k}</span>
              <span className="text-right font-bold">{row.v}</span>
            </div>
          ))}
          <p className="text-[12.5px] leading-normal font-normal opacity-60">Our team replies by email to your contact address.</p>
        </div>
      </form>
    </div>
  );
}
