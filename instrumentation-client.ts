import * as Sentry from "@sentry/nextjs";
import { hasAnalyticsConsentInCookieHeader, CONSENT_CHANGED_EVENT } from "@/lib/consent";

/**
 * Client-side Sentry initialization.
 *
 * Next 16 (Turbopack) loads this file automatically for the browser runtime —
 * it is the replacement for the old `sentry.client.config.ts`, which was never
 * wired up (no `withSentryConfig` webpack injection + Turbopack = that file was
 * dead code, so no browser error ever reached Sentry).
 *
 * Consent posture (mirrors the server config):
 *   - Error monitoring runs regardless of the analytics cookie — keeping the
 *     Services secure/working is a legitimate-interest basis (TZ PDPA §32(a),
 *     GDPR Art. 6(1)(f)). Without this, a client-only crash is invisible.
 *   - Session Replay IS analytics-category processing, so it only turns on with
 *     explicit analytics consent, and tears down on mid-session withdrawal.
 *   - When analytics consent is absent, `beforeSend` strips user-identifying
 *     fields; the error + stack still reach Sentry.
 */

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

function analyticsConsent(): boolean {
  if (typeof document === "undefined") return false;
  return hasAnalyticsConsentInCookieHeader(document.cookie);
}

if (dsn) {
  const consent = analyticsConsent();

  Sentry.init({
    dsn,
    tracesSampleRate: 0.1,
    // Replay is consent-gated; session sampling stays off either way to protect
    // the free-tier quota, and we only capture replays around errors.
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: consent ? 1.0 : 0,
    integrations: [
      // Surface browser-side console.error as issues — the client mirror of the
      // server/edge capture, so nothing slips through unreported.
      Sentry.captureConsoleIntegration({ levels: ["error"] }),
      ...(consent ? [Sentry.replayIntegration({ maskAllText: true, blockAllMedia: true })] : []),
    ],
    ignoreErrors: [
      /HMR update/i,
      /ResizeObserver loop/i,
      /Non-Error promise rejection/i,
    ],
    beforeSend(event) {
      if (!analyticsConsent()) {
        if (event.user) event.user = undefined;
        const headers = event.request?.headers;
        if (headers) {
          delete headers["User-Agent"];
          delete headers["Referer"];
        }
      }
      return event;
    },
  });

  // Mid-session withdrawal: once Replay is live for a session, a later
  // Reject-all / analytics un-tick must stop it. saveConsent/rejectAllConsent
  // dispatch CONSENT_CHANGED_EVENT after the cookie write; close the client
  // (flushes pending events, then no-ops further capture for this page load).
  if (typeof window !== "undefined") {
    window.addEventListener(CONSENT_CHANGED_EVENT, () => {
      if (!analyticsConsent()) {
        const client = Sentry.getClient();
        void Promise.resolve(client?.close?.()).catch(() => {
          /* flush failures offline are expected */
        });
      }
    });
  }
}

// Instruments client-side navigations as Sentry tracing spans (Next 16 hook).
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
