import * as Sentry from "@sentry/nextjs";

/**
 * Sentry client-side initialization.
 *
 * Gated on two conditions:
 *   1. NEXT_PUBLIC_SENTRY_DSN present (half-provisioned local envs stay silent).
 *   2. The user has granted analytics consent via the mcs_consent cookie.
 *      Without analytics consent we skip init entirely — the Sentry SDK
 *      never sends a request, no Session Replay events are captured, no
 *      trace headers are injected. Matches GDPR / TZ PDPA treatment of
 *      error reporting as analytics-category processing.
 *
 * Caveat: this check runs once at bundle load. If the user withdraws consent
 * mid-session, the page they're on still has Sentry live until they navigate
 * or reload. The preference center documents this in its description text.
 */

const CONSENT_COOKIE_NAME = "mcs_consent";
const CONSENT_POLICY_VERSION = 1;

function hasAnalyticsConsent(): boolean {
  if (typeof document === "undefined") return false;
  const match = document.cookie
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${CONSENT_COOKIE_NAME}=`));
  if (!match) return false;
  try {
    const raw = match.slice(CONSENT_COOKIE_NAME.length + 1);
    // document.cookie returns the URL-decoded value already, but older
    // browsers and some proxies leave it encoded; decodeURIComponent
    // tolerates both.
    let decoded = raw;
    try { decoded = decodeURIComponent(raw); } catch { /* keep raw */ }
    const parsed = JSON.parse(decoded) as {
      v?: number;
      choices?: { analytics?: boolean };
    };
    return parsed?.v === CONSENT_POLICY_VERSION && parsed?.choices?.analytics === true;
  } catch {
    return false;
  }
}

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn && hasAnalyticsConsent()) {
  Sentry.init({
    dsn,
    integrations: [
      // send console.log, console.warn, and console.error calls as logs to Sentry
      Sentry.consoleLoggingIntegration({ levels: ["log", "warn", "error"] }),
    ],
    tracesSampleRate: 0.1,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 1.0,
    // Don't send events for a known-benign class: Next.js dev-only HMR
    // hiccups and extension-injected globals never need a report.
    ignoreErrors: [
      /HMR update/i,
      /ResizeObserver loop/i,
      /Non-Error promise rejection/i,
    ],
  });
}

// Mid-session withdrawal (review finding F5): after Sentry has been initialised
// for a session, a later Reject-all or an Analytics un-tick needs to tear the
// client down — otherwise beacons keep flowing until the next navigation.
// saveConsent / rejectAllConsent dispatch `mcs:consent-changed` after the
// cookie write succeeds; we listen here and close the SDK when consent flips
// from granted to denied. We cannot re-init on the opposite transition (the
// SDK is single-init per page), so a user who later grants again inside the
// same tab only resumes error reporting on the next full navigation.
if (typeof window !== "undefined") {
  window.addEventListener("mcs:consent-changed", () => {
    if (!hasAnalyticsConsent()) {
      const client = Sentry.getClient();
      // `close()` flushes pending events then stops the client; subsequent
      // Sentry.captureException calls become no-ops for this page load.
      void Promise.resolve(client?.close()).catch(() => { /* flush failures are expected offline */ });
    }
  });
}
