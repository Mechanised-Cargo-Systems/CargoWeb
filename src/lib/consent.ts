/**
 * Cookie-consent single source of truth.
 *
 * Isomorphic by design: no `next/headers` or Node-only imports here, so this
 * module can be pulled into client bundles (Sentry client config, banner,
 * UserMenu) AND edge-runtime code AND Server Components without crossing a
 * runtime boundary. `serverReadConsent` lives in `./consent-server.ts`
 * because it uses `next/headers`.
 *
 * Decisions encoded here (see scratchpad/tier2-cookie-consent-design.md for
 * the research trail):
 *   - HTTP cookie, not localStorage: RSC must be able to read it in the root
 *     layout before paint, otherwise analytics scripts flash on first render.
 *   - 6-month Max-Age per CNIL recommendation (also echoed by the ICO).
 *   - Versioned (`v`) so a material policy change invalidates stored choices.
 *   - NOT HttpOnly — the client banner needs to read it on first paint to
 *     avoid a layout-shift flash when a valid choice is already stored.
 *     The value holds no identifier; it's only an opt-in map.
 *
 * Defaults are OFF for everything non-essential, per GDPR Art. 4(11) and
 * the CJEU Planet49 ruling. Necessary is always true because the auth-session
 * cookie is a prerequisite for anyone who's signed in.
 */

export const CONSENT_COOKIE_NAME = "mcs_consent";
export const CONSENT_POLICY_VERSION = 1;
export const CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 180; // ~6 months

/**
 * Custom DOM event the server action's success handler fires on the client
 * so the already-loaded Sentry client can tear itself down on a mid-session
 * analytics withdrawal (see sentry.client.config.ts). Also used by the
 * preference-center-opens-from-anywhere affordance (CookiePreferencesLink
 * dispatches `mcs:open-consent`).
 */
export const CONSENT_CHANGED_EVENT = "mcs:consent-changed";
export const OPEN_CONSENT_EVENT = "mcs:open-consent";

export interface ConsentChoices {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
}

export interface ConsentRecord {
  v: number;
  ts: number;
  choices: ConsentChoices;
}

/**
 * Baseline choices used before a user makes a decision OR after they withdraw.
 * Everything non-essential starts off.
 */
export function defaultChoices(): ConsentChoices {
  return { necessary: true, analytics: false, marketing: false };
}

/**
 * Accept-all shortcut. Still records necessary explicitly so the audit row
 * matches what the user saw on screen.
 */
export function acceptAllChoices(): ConsentChoices {
  return { necessary: true, analytics: true, marketing: true };
}

/**
 * Parse a raw cookie value into a record, defensively. Returns null if the
 * cookie is absent, malformed, from an older policy version, or structurally
 * invalid. Callers treat null as "no valid consent yet" and show the banner.
 */
export function parseConsent(raw: string | undefined | null): ConsentRecord | null {
  if (!raw) return null;
  try {
    const decoded = decodeURIComponent(raw);
    const parsed = JSON.parse(decoded);
    if (typeof parsed !== "object" || parsed === null) return null;
    const { v, ts, choices } = parsed as Partial<ConsentRecord>;
    if (typeof v !== "number" || typeof ts !== "number" || typeof choices !== "object" || choices === null) {
      return null;
    }
    const c = choices as Partial<ConsentChoices>;
    if (typeof c.analytics !== "boolean" || typeof c.marketing !== "boolean") return null;
    return {
      v,
      ts,
      choices: { necessary: true, analytics: c.analytics, marketing: c.marketing },
    };
  } catch {
    return null;
  }
}

/** True iff the record is non-null AND matches the current policy version. */
export function isCurrentVersion(record: ConsentRecord | null): boolean {
  return record !== null && record.v === CONSENT_POLICY_VERSION;
}

/**
 * Serialise a record for the Set-Cookie header value. We pass raw JSON —
 * Next.js's `cookies().set()` / ResponseCookies writer URL-encodes the value
 * on the way out, so wrapping it in `encodeURIComponent` here would end up
 * with a double-encoded cookie (%257B... instead of %7B...) that `parseConsent`
 * then can't recover from in one decode pass.
 */
export function serializeConsent(record: ConsentRecord): string {
  return JSON.stringify(record);
}

/**
 * Isomorphic helper for parsing a raw `Cookie:` header (as seen in Sentry's
 * event.request.headers.cookie, in edge Request.headers.get('cookie'), or in
 * document.cookie). Returns true only when the cookie carries a current-
 * policy-version consent record with analytics opted in.
 *
 * Kept free of `next/headers` / Node APIs so it works in the edge runtime.
 */
export function hasAnalyticsConsentInCookieHeader(cookieHeader: string | null | undefined): boolean {
  if (!cookieHeader) return false;
  const match = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${CONSENT_COOKIE_NAME}=`));
  if (!match) return false;
  const raw = match.slice(CONSENT_COOKIE_NAME.length + 1);
  const record = parseConsent(raw);
  return isCurrentVersion(record) && record?.choices.analytics === true;
}
