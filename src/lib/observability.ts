import * as Sentry from "@sentry/nextjs";

/**
 * Central error reporter.
 *
 * This app deliberately swallows most failures into a typed `{ok:false}` or an
 * empty result so a user never sees a raw crash — but a swallowed failure that
 * no operator ever sees is how a broken RLS grant / migration / upstream outage
 * stays invisible for weeks (it just looks like "no data"). Every swallow point
 * routes through here instead of a bare `console.error`, so the failure lands:
 *   1. in the Vercel function log (unhashed, even in production), AND
 *   2. in Sentry as an issue tagged with `context` for grouping/search.
 *
 * Safe in every runtime: `Sentry.captureException` is a no-op when no DSN is
 * configured, and this module imports nothing runtime-specific, so server
 * components, server actions, route handlers, edge middleware and client
 * components can all call it.
 */
export function reportError(context: string, error: unknown, extra?: Record<string, unknown>): void {
  console.error(`[${context}]`, error);
  const err =
    error instanceof Error
      ? error
      : new Error(typeof error === "string" ? error : safeStringify(error));
  Sentry.captureException(err, { tags: { context }, ...(extra ? { extra } : {}) });
}

/** For "shouldn't happen, not fatal" signals that still deserve operator eyes. */
export function reportMessage(context: string, message: string, extra?: Record<string, unknown>): void {
  console.warn(`[${context}]`, message);
  Sentry.captureMessage(message, { level: "warning", tags: { context }, ...(extra ? { extra } : {}) });
}

function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}
