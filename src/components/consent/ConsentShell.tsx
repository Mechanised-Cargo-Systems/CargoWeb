"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { CookieBanner } from "./CookieBanner";
import { PreferenceCenter } from "./PreferenceCenter";
import { OPEN_CONSENT_EVENT, type ConsentChoices } from "@/lib/consent";

/**
 * Client shell that owns banner/preference-center visibility.
 *
 * Mounted once at the root layout (not inside PublicChrome) so the preference
 * center is reachable from any route — the portal's UserMenu dispatches
 * `mcs:open-consent` and this shell handles it, satisfying the "withdrawal
 * must be as easy as giving consent" rule from GDPR Art. 7(3) and TZ-PDPA-07
 * (review finding F3).
 *
 * Banner visibility is gated on pathname so authenticated users mid-task in
 * /portal don't see a banner — they already crossed the strictly-necessary
 * cookies boundary at sign-in. The preference center is still available via
 * the UserMenu.
 *
 * Review fixes DP-01/F1-correctness: the preference center exposes TWO
 * distinct callbacks (`onCancel` and `onSaved`). Closing via Cancel / Escape
 * / backdrop no longer silently dismisses the banner — only a real save
 * records the choice. Otherwise a user who opened Preferences to read and
 * then pressed Escape would see the banner disappear with no cookie set and
 * no audit row to prove either decision.
 */
export function ConsentShell({
  showBannerInitial,
  initialChoices,
}: {
  showBannerInitial: boolean;
  initialChoices: ConsentChoices;
}) {
  const pathname = usePathname();
  const inPortal = pathname?.startsWith("/portal") ?? false;

  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [preferenceOpen, setPreferenceOpen] = useState(false);

  // Listen for the open-consent event (dispatched by CookiePreferencesLink
  // in the footer, in UserMenu inside the portal, or anywhere else that
  // adds the link). The event name comes from consent.ts so it's a single
  // string across dispatchers and the listener.
  useEffect(() => {
    const handler = () => setPreferenceOpen(true);
    document.addEventListener(OPEN_CONSENT_EVENT, handler);
    return () => document.removeEventListener(OPEN_CONSENT_EVENT, handler);
  }, []);

  const handleBannerSaved = useCallback(() => {
    setBannerDismissed(true);
  }, []);

  const openPreferences = useCallback(() => {
    setPreferenceOpen(true);
  }, []);

  // Cancel path: close the modal, leave the banner alone. If the banner was
  // already up, it stays up — the user has not made a choice yet.
  const cancelPreferences = useCallback(() => {
    setPreferenceOpen(false);
  }, []);

  // Save-success path: close the modal AND dismiss the banner, because a
  // choice has now been persisted (cookie + audit row).
  const savedPreferences = useCallback(() => {
    setPreferenceOpen(false);
    setBannerDismissed(true);
  }, []);

  const bannerVisible = showBannerInitial && !bannerDismissed && !inPortal;

  return (
    <>
      {bannerVisible && (
        <CookieBanner onSaved={handleBannerSaved} onOpenPreferences={openPreferences} />
      )}
      {preferenceOpen && (
        <PreferenceCenter
          initialChoices={initialChoices}
          onCancel={cancelPreferences}
          onSaved={savedPreferences}
          wasBannerVisible={bannerVisible}
        />
      )}
    </>
  );
}
