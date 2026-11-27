import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { serverReadConsent } from "@/lib/consent-server";

/**
 * Server-side gate for analytics scripts.
 *
 * Why this is the hinge of the whole consent system:
 *   - Compliance only matters if non-essential scripts actually don't load
 *     before consent. Hiding them in CSS or waiting to call them client-side
 *     would still send a network request on first render.
 *   - By reading the cookie server-side and conditionally emitting the
 *     components, the browser never receives the Analytics/SpeedInsights
 *     payload until the user has flipped the analytics toggle on.
 *
 * Note: Vercel Analytics and Speed Insights are cookieless, but EU regulators
 * (CNIL in particular) still expect them to be consent-gated because they
 * fingerprint IP + UA server-side. We gate them regardless.
 *
 * Sentry's client init is gated separately in sentry.client.config.ts — that
 * module reads the cookie synchronously before calling Sentry.init.
 */
export async function AnalyticsGate() {
  const { record, hasValidChoice } = await serverReadConsent();
  const analyticsAllowed = hasValidChoice && record?.choices.analytics === true;
  if (!analyticsAllowed) return null;
  return (
    <>
      <Analytics />
      <SpeedInsights />
    </>
  );
}
