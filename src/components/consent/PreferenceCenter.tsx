"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { saveConsent } from "@/app/actions/consent";
import { CONSENT_CHANGED_EVENT, type ConsentChoices } from "@/lib/consent";

/**
 * Granular preference center. Modal, with WCAG-compliant focus handling:
 *   - role="dialog" + aria-modal="true" + aria-labelledby
 *   - Focus moves to the first content control (Analytics checkbox) on open —
 *     NOT the Cancel button, so a keyboard user's reflex Space-press doesn't
 *     discard their interaction (review finding F6-ux).
 *   - Tab/Shift+Tab cycles inside the dialog
 *   - Escape calls onCancel (does NOT save)
 *   - Backdrop click calls onCancel (does NOT save)
 *
 * Cancel and Save are passed as separate callbacks so dismissal is
 * distinguishable from a recorded choice (DP-01/F1-correctness).
 *
 * The toggles follow TZ-PDPA-05 and GDPR-05:
 *   - Necessary is on and locked (SUP-03): rendered as a disabled checked
 *     checkbox with an "ALWAYS ON" badge so users see it, not a hidden
 *     assumption.
 *   - Analytics and Marketing default OFF (DP-03); user must flip them.
 *
 * Save and Cancel share visual weight (DP-02): neither carries a brand-red
 * fill, matching the first-layer banner's equal-weight stance.
 *
 * Note on SSR safety: this component is only rendered by ConsentShell when
 * its `preferenceOpen` state becomes true, which can only happen through a
 * user interaction on the client. React never evaluates PreferenceCenter
 * during server render, so `createPortal(..., document.body)` is safe to
 * call directly without a `mounted` guard.
 */
export function PreferenceCenter({
  initialChoices,
  onCancel,
  onSaved,
  wasBannerVisible,
}: {
  initialChoices: ConsentChoices;
  onCancel: () => void;
  onSaved: () => void;
  wasBannerVisible: boolean;
}) {
  const [analytics, setAnalytics] = useState(initialChoices.analytics);
  const [marketing, setMarketing] = useState(initialChoices.marketing);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const dialogRef = useRef<HTMLDivElement>(null);
  const firstFocusableRef = useRef<HTMLInputElement>(null);

  // Focus the first user-decision control (Analytics checkbox) when the
  // dialog opens. A reflex Space-press then toggles the user's actual choice
  // instead of firing Cancel.
  useEffect(() => {
    firstFocusableRef.current?.focus();
  }, []);

  // Escape closes without saving; Tab cycles inside the dialog so keyboard
  // users can't tab-escape to the page behind it.
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onCancel();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onCancel]);

  const handleSave = useCallback(() => {
    setError(null);
    startTransition(async () => {
      const r = await saveConsent(
        { analytics, marketing },
        wasBannerVisible ? "grant" : "update",
      );
      if (!r.ok) {
        setError(r.error?.message ?? "Couldn't save your choice. Try again.");
        return;
      }
      // Tell any already-initialised client SDKs (Sentry in particular) that
      // the user's choice has changed, so they can tear themselves down if
      // consent was withdrawn (review F5). The RSC refresh from
      // revalidatePath will drop AnalyticsGate from the next render, but the
      // currently-loaded Vercel Analytics / Sentry stay running until this
      // event fires their cleanup hooks.
      document.dispatchEvent(new CustomEvent(CONSENT_CHANGED_EVENT));
      onSaved();
    });
  }, [analytics, marketing, onSaved, wasBannerVisible]);

  return createPortal(
    <div
      className="fixed inset-0 z-[1000] flex items-end justify-center bg-ink/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(e) => {
        // Click on the backdrop closes without saving (equivalent to Cancel).
        // Click inside the card doesn't bubble.
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="mcs-pref-title"
        aria-describedby="mcs-pref-desc"
        className="flex max-h-[90vh] w-full max-w-[520px] flex-col overflow-hidden rounded-t-card border border-line bg-surface sm:rounded-card"
      >
        <header className="flex flex-col gap-1.5 border-b border-line px-5 py-4 sm:px-6">
          <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-redink">
            PRIVACY
          </span>
          <h2 id="mcs-pref-title" className="text-[20px] leading-tight font-black tracking-tight text-ink">
            Cookie preferences
          </h2>
          <p id="mcs-pref-desc" className="text-[12.5px] leading-[1.5] font-normal text-mute">
            Choose which categories of cookies we can use. You can change this any time from the footer link
            or, inside the portal, from your account menu.
          </p>
        </header>

        <div className="flex flex-col gap-3 overflow-y-auto px-5 py-4 sm:px-6">
          <CategoryRow
            id="cat-necessary"
            label="Strictly necessary"
            checked={true}
            lockedOn
            onChange={() => {}}
            body="Sign-in session (Supabase), security, and the brief autosave inside the client portal. Required for the portal to work at all; cannot be switched off."
          />
          <CategoryRow
            id="cat-analytics"
            label="Analytics"
            checked={analytics}
            disabled={isPending}
            onChange={setAnalytics}
            body="Aggregate page-view and performance measurement via Vercel Analytics and Vercel Speed Insights (both cookieless) plus Sentry Session Replay on client errors. Data is pseudonymised and processed outside Tanzania (EU/US). Server-side error logs still fire for service security but drop your IP / URL / user-agent when this is off."
            inputRef={firstFocusableRef}
          />
          <CategoryRow
            id="cat-marketing"
            label="Marketing"
            checked={marketing}
            disabled={isPending}
            onChange={setMarketing}
            body="Not currently used. Reserved for future campaign attribution and would require you to opt in here before any marketing cookie is set."
          />
        </div>

        {error && (
          <p role="alert" className="mx-5 mb-2 rounded-[12px] bg-wash px-3 py-2 text-[12.5px] font-semibold text-redink sm:mx-6">
            {error}
          </p>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-sunk/40 px-5 py-4 sm:px-6">
          <Link
            href="/privacy"
            className="text-[12px] leading-[1.4] font-bold text-redink underline underline-offset-2"
          >
            Read the full policy
          </Link>
          {/*
           * Save and Cancel share identical visual treatment (DP-02):
           * same border, same surface fill, same text color. The second
           * layer honours the same equal-weight stance as the first-layer
           * banner — no brand-red nudge toward one option over the other.
           */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={isPending}
              className="inline-flex cursor-pointer items-center justify-center rounded-button border border-line bg-surface px-4 py-2.5 text-[13px] leading-none font-bold text-ink hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-redink disabled:cursor-not-allowed disabled:opacity-60 disabled:transform-none"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isPending}
              className="inline-flex cursor-pointer items-center justify-center rounded-button border border-line bg-surface px-4 py-2.5 text-[13px] leading-none font-bold text-ink hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-redink disabled:cursor-not-allowed disabled:opacity-60 disabled:transform-none"
            >
              {isPending ? "Saving…" : "Save choices"}
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body,
  );
}

/**
 * `lockedOn` marks a category that is permanently on (strictly necessary) and
 * shows the "ALWAYS ON" badge. `disabled` is for transient states (pending
 * save) and does NOT show the badge — otherwise the badge would read as a
 * false statement while every checkbox is temporarily locked during a save.
 *
 * `inputRef` lets the parent attach the initial-focus ref directly to the
 * checkbox element (the first content control), so a reflex Space-press on
 * open toggles the user's actual choice instead of firing a Cancel button.
 */
function CategoryRow({
  id,
  label,
  checked,
  disabled,
  lockedOn,
  onChange,
  body,
  inputRef,
}: {
  id: string;
  label: string;
  checked: boolean;
  disabled?: boolean;
  lockedOn?: boolean;
  onChange: (next: boolean) => void;
  body: string;
  inputRef?: React.Ref<HTMLInputElement>;
}) {
  const isDisabled = disabled || lockedOn;
  return (
    <label
      htmlFor={id}
      className="flex items-start gap-3 rounded-input border border-line bg-sunk/30 px-3.5 py-3"
    >
      <input
        id={id}
        ref={inputRef}
        type="checkbox"
        checked={checked}
        disabled={isDisabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-4 shrink-0 accent-red disabled:cursor-not-allowed disabled:opacity-80"
        aria-describedby={`${id}-desc`}
      />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[13.5px] leading-tight font-bold text-ink">
          {label}
          {lockedOn && <span className="ml-2 rounded-pill bg-wash px-1.5 py-0.5 text-[9px] leading-none font-black tracking-[0.1em] text-redink">ALWAYS ON</span>}
        </span>
        <span id={`${id}-desc`} className="text-[12px] leading-[1.5] font-normal text-mute">
          {body}
        </span>
      </div>
    </label>
  );
}
