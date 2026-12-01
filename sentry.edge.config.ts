import * as Sentry from "@sentry/nextjs";
import { hasAnalyticsConsentInCookieHeader } from "@/lib/consent";

/**
 * Sentry edge-runtime initialization — covers middleware.ts and any route
 * handlers configured with `export const runtime = 'edge'`. Same consent gate
 * and PII-scrub posture as sentry.server.config.ts (see that file's header
 * for the legal rationale).
 *
 * Previously this config omitted even the secrets-scrub that the server
 * config had (review finding F2), so Cookie / Authorization headers could
 * leak on edge errors. Fixed here.
 */
const dsn = process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN;

const SECRET_HEADERS = ["authorization", "cookie", "x-upstash-redis-rest-token"];
const PII_HEADERS = ["x-forwarded-for", "x-real-ip", "x-vercel-forwarded-for", "user-agent", "referer"];

function narrowUrlToPath(url: string | undefined): string | undefined {
  if (!url) return url;
  try {
    const parsed = new URL(url);
    return parsed.pathname;
  } catch {
    return undefined;
  }
}

if (dsn) {
  Sentry.init({
    dsn,
    integrations: [
      // console.* as Sentry *logs*.
      Sentry.consoleLoggingIntegration({ levels: ["log", "warn", "error"] }),
      // console.error as Sentry *issues* — mirrors the server config.
      Sentry.captureConsoleIntegration({ levels: ["error"] }),
    ],
    tracesSampleRate: 0.1,
    beforeSend(event) {
      const headers = event.request?.headers;
      const cookieHeader = typeof headers?.cookie === "string" ? headers.cookie : null;
      const consentGranted = hasAnalyticsConsentInCookieHeader(cookieHeader);

      if (!consentGranted) {
        if (headers) {
          for (const key of PII_HEADERS) {
            if (headers[key]) delete headers[key];
          }
        }
        if (event.user) event.user = undefined;
        if (event.request?.url) {
          const narrowed = narrowUrlToPath(event.request.url);
          if (narrowed) event.request.url = narrowed;
          else delete event.request.url;
        }
        if (event.request?.data) delete event.request.data;
        if (event.breadcrumbs) {
          event.breadcrumbs = event.breadcrumbs.map((b) => ({ ...b, data: undefined }));
        }
      }

      if (headers) {
        for (const key of SECRET_HEADERS) {
          if (headers[key]) headers[key] = "[filtered]";
        }
      }

      return event;
    },
  });
}
