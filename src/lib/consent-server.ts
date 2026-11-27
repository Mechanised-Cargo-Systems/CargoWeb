import { cookies } from "next/headers";
import {
  CONSENT_COOKIE_NAME,
  isCurrentVersion,
  parseConsent,
  type ConsentRecord,
} from "./consent";

/**
 * Server-only read of the consent cookie. Split out of `./consent.ts` so
 * client bundles (banner, UserMenu, Sentry client config) can import the
 * isomorphic parts of consent without hitting `next/headers` — Turbopack
 * refuses that import when it reaches a client component.
 *
 * Use this from Server Components, Route Handlers, and Server Actions only.
 * Edge-runtime and client code: use `hasAnalyticsConsentInCookieHeader` on
 * a raw cookie header string instead.
 */
export async function serverReadConsent(): Promise<{
  record: ConsentRecord | null;
  hasValidChoice: boolean;
}> {
  const store = await cookies();
  const raw = store.get(CONSENT_COOKIE_NAME)?.value;
  const record = parseConsent(raw);
  return { record, hasValidChoice: isCurrentVersion(record) };
}
