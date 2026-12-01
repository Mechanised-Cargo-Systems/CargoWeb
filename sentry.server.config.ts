import * as Sentry from "@sentry/nextjs";
import { hasAnalyticsConsentInCookieHeader } from "@/lib/consent";

/**
 * Sentry server-side initialization. Server component failures, server action
 * exceptions, and middleware throws all funnel through here.
 *
 * Consent-and-PII posture (per review finding F1/F4):
 *   - Sentry.init runs whenever a DSN is set; errors are a legitimate-interest
 *     processing basis for keeping the Services secure (TZ PDPA §32(a), GDPR
 *     Art. 6(1)(f)) and we need to see them regardless of the user's analytics
 *     choice.
 *   - `beforeSend` strips user-identifying fields (IP, user-agent, request URL
 *     narrowed to pathname) when the request's consent cookie does NOT grant
 *     analytics. The error class, stack trace, and pathname still reach
 *     Sentry — enough to debug, no PII.
 *   - Authorization / Cookie / Upstash-token headers are always scrubbed, as
 *     before — these can carry secrets, which legitimate interest does not
 *     authorise sending to a processor.
 *
 * Mirrors sentry.edge.config.ts; keep them in sync when adjusting the
 * scrub list or the consent gate.
 */
const dsn = process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN;

const SECRET_HEADERS = ["authorization", "cookie", "x-upstash-redis-rest-token"];
const PII_HEADERS = ["x-forwarded-for", "x-real-ip", "x-vercel-forwarded-for", "user-agent", "referer"];

function narrowUrlToPath(url: string | undefined): string | undefined {
  if (!url) return url;
  try {
    const parsed = new URL(url);
    return parsed.pathname; // drop host + querystring (can carry user ids / tokens)
  } catch {
    return undefined;
  }
}

if (dsn) {
  Sentry.init({
    dsn,
    integrations: [
      // console.* as Sentry *logs* (breadcrumb-style visibility).
      Sentry.consoleLoggingIntegration({ levels: ["log", "warn", "error"] }),
      // console.error as Sentry *issues* — the safety net for every swallowed
      // failure (typed {ok:false} / empty result) so a broken grant/migration/
      // upstream outage surfaces instead of looking like "no data". Pairs with
      // src/lib/observability.ts for explicitly-tagged captures.
      Sentry.captureConsoleIntegration({ levels: ["error"] }),
    ],
    tracesSampleRate: 0.1,
    beforeSend(event) {
      const headers = event.request?.headers;
      // Capture consent state BEFORE scrubbing the cookie header — the scrub
      // would otherwise overwrite it with "[filtered]" and defeat the check.
      const cookieHeader = typeof headers?.cookie === "string" ? headers.cookie : null;
      const consentGranted = hasAnalyticsConsentInCookieHeader(cookieHeader);

      if (!consentGranted) {
        if (headers) {
          for (const key of PII_HEADERS) {
            if (headers[key]) delete headers[key];
          }
        }
        // event.user carries ip_address when Sentry auto-captures it.
        if (event.user) {
          event.user = undefined;
        }
        // Narrow URL to pathname only — query strings can carry user ids / tokens.
        if (event.request?.url) {
          const narrowed = narrowUrlToPath(event.request.url);
          if (narrowed) event.request.url = narrowed;
          else delete event.request.url;
        }
        // Request body (server-action form payloads) and breadcrumb data can
        // carry PII — drop them when analytics consent is absent.
        if (event.request?.data) delete event.request.data;
        if (event.breadcrumbs) {
          event.breadcrumbs = event.breadcrumbs.map((b) => ({ ...b, data: undefined }));
        }
      }

      // Always scrub secrets, after the consent check.
      if (headers) {
        for (const key of SECRET_HEADERS) {
          if (headers[key]) headers[key] = "[filtered]";
        }
      }

      return event;
    },
  });
}
