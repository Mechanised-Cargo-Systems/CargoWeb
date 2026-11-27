/**
 * Next.js instrumentation hook. Fires once per runtime (nodejs / edge) so
 * Sentry's two config files load into the correct runtime.
 *
 * The functions in these configs no-op when NEXT_PUBLIC_SENTRY_DSN is
 * absent, so this file is safe to keep committed regardless of environment.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config");
  }
  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

// Captures errors Next itself bubbles up from Server Components / actions.
export async function onRequestError(...args: Parameters<typeof import("@sentry/nextjs").captureRequestError>) {
  const Sentry = await import("@sentry/nextjs");
  Sentry.captureRequestError(...args);
}
