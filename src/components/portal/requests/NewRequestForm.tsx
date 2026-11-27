"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";
import {
  DIRECTION_OPTIONS,
  MODE_OPTIONS,
  type FreightMode,
  type ShipmentDirection,
} from "@/lib/freight";
import { createRequest } from "@/app/portal/(app)/requests/actions";

/**
 * New-request form. Deliberately one page (not a multi-step wizard) — most
 * fields are optional, so a stranger can submit with just a title + one-line
 * summary and the ops team fills in the blanks via messages.
 *
 * Tier 1 additions over the first cut:
 *   - localStorage autosave of the in-progress draft so an accidental tab
 *     close / reload doesn't lose a long brief. Debounced 600ms so we
 *     don't thrash the storage write loop. Cleared on successful submit.
 *   - <datalist> autocomplete on origin/destination from `savedLocations`
 *     (passed in from the page) so repeat clients pick from their own
 *     history instead of retyping.
 */

const DRAFT_KEY = "mcs-portal-draft-request-v1";

type DraftShape = {
  title: string;
  direction: ShipmentDirection | "";
  mode: FreightMode | "";
  origin: string;
  destination: string;
  incoterm: string;
  cargoSummary: string;
  cargoValueUsd: string;
};

const EMPTY_DRAFT: DraftShape = {
  title: "", direction: "", mode: "", origin: "", destination: "", incoterm: "", cargoSummary: "", cargoValueUsd: "",
};

function readDraft(): DraftShape {
  if (typeof window === "undefined") return EMPTY_DRAFT;
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return EMPTY_DRAFT;
    const parsed = JSON.parse(raw) as Partial<DraftShape>;
    // Belt-and-braces: never trust localStorage content types.
    return {
      title: typeof parsed.title === "string" ? parsed.title : "",
      direction: parsed.direction === "import" || parsed.direction === "export" ? parsed.direction : "",
      mode: parsed.mode === "sea" || parsed.mode === "air" || parsed.mode === "road" ? parsed.mode : "",
      origin: typeof parsed.origin === "string" ? parsed.origin : "",
      destination: typeof parsed.destination === "string" ? parsed.destination : "",
      incoterm: typeof parsed.incoterm === "string" ? parsed.incoterm : "",
      cargoSummary: typeof parsed.cargoSummary === "string" ? parsed.cargoSummary : "",
      cargoValueUsd: typeof parsed.cargoValueUsd === "string" ? parsed.cargoValueUsd : "",
    };
  } catch {
    return EMPTY_DRAFT;
  }
}

export function NewRequestForm({
  savedOrigins = [],
  savedDestinations = [],
}: {
  savedOrigins?: string[];
  savedDestinations?: string[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [direction, setDirection] = useState<ShipmentDirection | "">("");
  const [mode, setMode] = useState<FreightMode | "">("");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [incoterm, setIncoterm] = useState("");
  const [cargoSummary, setCargoSummary] = useState("");
  const [cargoValueUsd, setCargoValueUsd] = useState("");
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const skipNextSave = useRef(true);

  // Hydrate from localStorage on mount — client-only, so this runs once.
  // Setting state inside the effect is the standard SSR-safe hydration pattern
  // (localStorage is unavailable server-side, so lazy useState initializers
  // won't work here). The React Compiler's "cascading render" warning is
  // deliberately overridden for this one-shot hydrate.
  useEffect(() => {
    const draft = readDraft();
    if (draft.title || draft.cargoSummary || draft.origin || draft.destination) {
      /* eslint-disable react-hooks/set-state-in-effect */
      setTitle(draft.title);
      setDirection(draft.direction);
      setMode(draft.mode);
      setOrigin(draft.origin);
      setDestination(draft.destination);
      setIncoterm(draft.incoterm);
      setCargoSummary(draft.cargoSummary);
      setCargoValueUsd(draft.cargoValueUsd);
      setDraftRestored(true);
      /* eslint-enable react-hooks/set-state-in-effect */
    }
    setDraftLoaded(true);
    // Allow saves after first load — subsequent state changes write to LS.
    skipNextSave.current = false;
  }, []);

  // Debounced autosave. 600ms gives the user time to stop typing between
  // writes without feeling laggy; well inside the "did I lose this?" tab-close
  // window.
  useEffect(() => {
    if (!draftLoaded || skipNextSave.current) return;
    const timer = setTimeout(() => {
      try {
        const draft: DraftShape = { title, direction, mode, origin, destination, incoterm, cargoSummary, cargoValueUsd };
        // Only store if there's SOMETHING — empty draft just removes the key.
        const hasContent = Object.values(draft).some((v) => (typeof v === "string" ? v.trim() : v));
        if (hasContent) window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        else window.localStorage.removeItem(DRAFT_KEY);
      } catch {
        // Quota exceeded / private mode — degrade silently.
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [title, direction, mode, origin, destination, incoterm, cargoSummary, cargoValueUsd, draftLoaded]);

  function clearDraft() {
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
  }

  function discardDraft() {
    clearDraft();
    setTitle("");
    setDirection("");
    setMode("");
    setOrigin("");
    setDestination("");
    setIncoterm("");
    setCargoSummary("");
    setCargoValueUsd("");
    setDraftRestored(false);
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>, submit: boolean) {
    e.preventDefault();
    setError(null);
    const fd = new FormData();
    fd.set("title", title.trim());
    if (direction) fd.set("direction", direction);
    if (mode) fd.set("mode", mode);
    if (origin.trim()) fd.set("origin", origin.trim());
    if (destination.trim()) fd.set("destination", destination.trim());
    if (incoterm.trim()) fd.set("incoterm", incoterm.trim().toUpperCase());
    if (cargoSummary.trim()) fd.set("cargoSummary", cargoSummary.trim());
    if (cargoValueUsd.trim()) fd.set("cargoValueUsd", cargoValueUsd.trim());
    if (submit) fd.set("submit", "true");

    startTransition(async () => {
      try {
        const result = await createRequest(fd);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        // Successful create → clear the local draft; the server redirect
        // immediately follows.
        clearDraft();
      } catch (err) {
        if (err instanceof Error && !err.message.includes("NEXT_REDIRECT")) {
          console.error("[NewRequestForm] unexpected:", err);
          setError({ message: "Something went wrong. Please try again." });
        } else {
          clearDraft();
        }
      }
    });
  }

  const FIELD =
    "rounded-input border border-line bg-sunk px-4 py-3 text-[14.5px] leading-none font-medium text-ink placeholder:text-mute focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none disabled:opacity-60";
  const LABEL = "text-[11px] leading-none font-bold tracking-[0.08em] text-mute";

  return (
    <form className="flex flex-col gap-5 rounded-panel border border-line bg-surface p-[clamp(20px,3vw,28px)]" onSubmit={(e) => handleSubmit(e, true)}>
      {draftRestored && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-line bg-wash px-4 py-2.5 text-[12px] leading-tight font-semibold text-redink">
          <span>We restored your in-progress draft from this browser.</span>
          <button
            type="button"
            onClick={discardDraft}
            className="cursor-pointer font-bold underline underline-offset-[3px]"
            disabled={pending}
          >
            Start fresh
          </button>
        </div>
      )}

      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>TITLE</span>
        <input
          className={FIELD}
          placeholder="e.g. 40ft container from Dubai to Dar — household goods"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          required
          disabled={pending}
          aria-invalid={error?.field === "title"}
        />
      </label>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <span className={LABEL}>DIRECTION (OPTIONAL)</span>
          <SegmentedTabs
            options={[{ value: "", label: "Not sure" }, ...DIRECTION_OPTIONS]}
            value={direction}
            onChange={(v) => setDirection(v as ShipmentDirection | "")}
            aria-label="Direction"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className={LABEL}>MODE (OPTIONAL)</span>
          <SegmentedTabs
            options={[{ value: "", label: "Not sure" }, ...MODE_OPTIONS]}
            value={mode}
            onChange={(v) => setMode(v as FreightMode | "")}
            aria-label="Mode"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>ORIGIN</span>
          <input
            className={FIELD}
            placeholder="City, country"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            disabled={pending}
            list={savedOrigins.length > 0 ? "saved-origins" : undefined}
            autoComplete="off"
          />
          {savedOrigins.length > 0 && (
            <datalist id="saved-origins">
              {savedOrigins.map((v) => (<option key={v} value={v} />))}
            </datalist>
          )}
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>DESTINATION</span>
          <input
            className={FIELD}
            placeholder="City, country"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            disabled={pending}
            list={savedDestinations.length > 0 ? "saved-destinations" : undefined}
            autoComplete="off"
          />
          {savedDestinations.length > 0 && (
            <datalist id="saved-destinations">
              {savedDestinations.map((v) => (<option key={v} value={v} />))}
            </datalist>
          )}
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>INCOTERM (OPTIONAL)</span>
          <input className={FIELD} placeholder="CIF / FOB / DAP…" value={incoterm} onChange={(e) => setIncoterm(e.target.value)} maxLength={10} disabled={pending} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>CARGO VALUE (USD)</span>
          <input type="number" min="0" step="1" inputMode="numeric" className={FIELD} placeholder="e.g. 12000" value={cargoValueUsd} onChange={(e) => setCargoValueUsd(e.target.value)} disabled={pending} />
        </label>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>WHAT ARE YOU SHIPPING?</span>
        <textarea
          className={FIELD + " min-h-28 resize-y"}
          placeholder="Describe the cargo: contents, packaging, pallets, any special handling. If you have HS codes, include them."
          value={cargoSummary}
          onChange={(e) => setCargoSummary(e.target.value)}
          maxLength={2000}
          disabled={pending}
        />
      </label>

      {error && (
        <p role="alert" className="rounded-[14px] bg-wash px-4 py-3 text-[13px] leading-[1.4] font-semibold text-redink">
          {error.message}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Submitting…" : "Submit now"}
        </Button>
        <Button type="button" variant="secondary" disabled={pending} onClick={(e) => handleSubmit(e as unknown as FormEvent<HTMLFormElement>, false)}>
          Save as draft
        </Button>
        <button
          type="button"
          onClick={() => router.push("/portal/requests")}
          className="cursor-pointer text-[12.5px] font-bold text-mute hover:text-redink"
          disabled={pending}
        >
          Cancel
        </button>
      </div>
      <p className="text-[11.5px] leading-[1.4] font-normal text-mute">
        Drafts stay private to you until you submit. Submitted requests reach the ops inbox immediately. Your
        in-progress typing is autosaved to this browser and cleared on submit.
      </p>
    </form>
  );
}
