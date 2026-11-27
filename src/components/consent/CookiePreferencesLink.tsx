"use client";

import { OPEN_CONSENT_EVENT } from "@/lib/consent";

/**
 * Link that re-opens the preference center at any time. Used from the public
 * footer AND the portal UserMenu so withdrawal is one click from any route
 * (GDPR Art. 7(3) / TZ-PDPA-07: withdrawal as easy as consent).
 *
 * Why an event, not a shared context:
 *   - The footer, the UserMenu, and ConsentShell are all separate React
 *     trees. A context provider spanning them would need to live at
 *     layout.tsx, which is a Server Component — awkward.
 *   - A window-level custom event is a simple, zero-coupling signal. The
 *     shell listens for `mcs:open-consent` and opens.
 */
export function CookiePreferencesLink({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        document.dispatchEvent(new CustomEvent(OPEN_CONSENT_EVENT));
      }}
      className={
        className ??
        "cursor-pointer bg-transparent text-mute no-underline hover:text-redink hover:underline"
      }
    >
      Cookie preferences
    </button>
  );
}
