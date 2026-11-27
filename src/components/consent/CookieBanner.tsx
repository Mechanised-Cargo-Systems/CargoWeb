"use client";

import { useTransition } from "react";
import Link from "next/link";
import { acceptAllConsent, rejectAllConsent } from "@/app/actions/consent";
import { CONSENT_CHANGED_EVENT } from "@/lib/consent";

/**
 * First-layer consent banner. Non-blocking, fixed to the bottom, with three
 * controls of *equal visual prominence* on the first layer: Accept all,
 * Reject all, Preferences.
 *
 * Why equal weight matters, not just "nice":
 *   - EDPB Guidelines 03/2022 and CNIL enforcement (SHEIN EUR 150m Sept 2025,
 *     Vanity Fair EUR 750k Nov 2025) target banners that bury Reject.
 *   - Tanzania's PDPC commentary treats weighted layouts as failing the
 *     "freely given" limb (TZ-PDPA-13).
 *
 * The banner is non-modal (role="region"): it doesn't trap focus or block the
 * page. A separate PreferenceCenter is the modal for granular choice.
 */
export function CookieBanner({
  onSaved,
  onOpenPreferences,
}: {
  onSaved: () => void;
  onOpenPreferences: () => void;
}) {
  const [isPending, startTransition] = useTransition();

  const handleAccept = () => {
    startTransition(async () => {
      const r = await acceptAllConsent();
      if (r.ok) {
        document.dispatchEvent(new CustomEvent(CONSENT_CHANGED_EVENT));
        onSaved();
      }
    });
  };

  const handleReject = () => {
    startTransition(async () => {
      const r = await rejectAllConsent();
      if (r.ok) {
        document.dispatchEvent(new CustomEvent(CONSENT_CHANGED_EVENT));
        onSaved();
      }
    });
  };

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-0 z-[900] border-t border-line bg-surface/95 px-4 pt-4 pb-5 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur-sm sm:px-6 sm:pb-6 dark:bg-surface/92"
    >
      <div className="mx-auto flex max-w-content flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="flex flex-col gap-1">
          <p id="mcs-consent-headline" className="text-[13.5px] leading-[1.4] font-bold text-ink">
            We use cookies to run this site.
          </p>
          <p className="text-[12.5px] leading-[1.5] font-normal text-mute">
            Strictly necessary cookies (sign-in, security) load either way. Analytics and marketing need your
            consent and may transfer data outside Tanzania.{" "}
            <Link href="/privacy" className="font-bold text-redink underline underline-offset-2">
              Read the Privacy Policy
            </Link>
            .
          </p>
        </div>
        {/*
         * All three buttons share IDENTICAL visual weight — same size, same
         * outline/background, same text weight. The EDPB Banner Taskforce
         * Report (Jan 2023) and CNIL's 2024-2025 enforcement wave target
         * banners that elevate Accept with a brand-color fill while leaving
         * Reject as an outline/ghost; MCS does not compete for the user's
         * click with color.
         */}
        <div className="flex flex-wrap gap-2 sm:flex-nowrap">
          <button
            type="button"
            onClick={handleReject}
            disabled={isPending}
            className="inline-flex min-w-[112px] cursor-pointer items-center justify-center rounded-button border border-line bg-surface px-4 py-2.5 text-[13px] leading-none font-bold text-ink transition-transform duration-200 ease-lift hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-redink disabled:cursor-not-allowed disabled:opacity-60 disabled:transform-none"
          >
            Reject all
          </button>
          <button
            type="button"
            onClick={onOpenPreferences}
            disabled={isPending}
            className="inline-flex min-w-[112px] cursor-pointer items-center justify-center rounded-button border border-line bg-surface px-4 py-2.5 text-[13px] leading-none font-bold text-ink transition-transform duration-200 ease-lift hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-redink disabled:cursor-not-allowed disabled:opacity-60 disabled:transform-none"
          >
            Preferences
          </button>
          <button
            type="button"
            onClick={handleAccept}
            disabled={isPending}
            className="inline-flex min-w-[112px] cursor-pointer items-center justify-center rounded-button border border-line bg-surface px-4 py-2.5 text-[13px] leading-none font-bold text-ink transition-transform duration-200 ease-lift hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-redink disabled:cursor-not-allowed disabled:opacity-60 disabled:transform-none"
          >
            Accept all
          </button>
        </div>
      </div>
    </div>
  );
}
