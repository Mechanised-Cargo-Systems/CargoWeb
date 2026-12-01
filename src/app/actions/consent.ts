"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createHash } from "node:crypto";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/ratelimit";
import { reportError } from "@/lib/observability";
import {
  CONSENT_COOKIE_NAME,
  CONSENT_MAX_AGE_SECONDS,
  CONSENT_POLICY_VERSION,
  acceptAllChoices,
  defaultChoices,
  serializeConsent,
  type ConsentChoices,
  type ConsentRecord,
} from "@/lib/consent";
import type { Json } from "@/lib/supabase/types";

/**
 * Cookie-consent server actions.
 *
 * Three surfaces: `saveConsent` writes the user's granular choice,
 * `acceptAllConsent` and `rejectAllConsent` mirror the banner's first-layer
 * buttons. All three produce an audit row in `public.consent_log` so we can
 * demonstrate consent to the PDPC or an EU supervisory authority on request
 * (TZ PDPA GN 449C s.8; GDPR Art. 7(1)).
 *
 * Trust posture (post-review F6/F7/F4-corr/F3-corr):
 *   - FAIL CLOSED: in production, if the audit log can't be written or the
 *     service-role key is missing or the salt is weak, the action refuses
 *     and the cookie is NOT set. Consent evidence IS the compliance artefact.
 *   - Audit row is written BEFORE the cookie — if the row can't persist, the
 *     browser doesn't get a cookie that says "yes" with no way to prove it.
 *   - Rate-limit requires a recoverable identifier (IP). Missing in prod →
 *     error. Dev allows the shared "anon" bucket for ergonomics.
 *
 * Pseudonymised IP + UA via SHA-256 with a server-side salt; the raw values
 * never land in the DB. In production the salt MUST come from env (not the
 * published fallback), or startup throws.
 */

const IsProd = process.env.NODE_ENV === "production";
const DEV_FALLBACK_SALT = "mcs-consent-audit-default-salt-v1";

/**
 * Resolve the pseudonymisation salt at REQUEST time (audit must-fix).
 *
 * Returns null in production when the salt is missing/weak — the caller then
 * refuses the consent write and returns a typed error. Previously this check
 * was a module-top-level IIFE that THREW at import, which meant one missing env
 * var turned the entire consent subsystem into an app-level "Oops" the moment
 * any consent action module was loaded. Same fail-closed security posture (the
 * salt lives in a public repo, so unsalted IPv4 + common UA hashes are
 * rainbow-tableable in minutes), but degraded to a clean error instead of a
 * whole-route crash.
 */
function resolveAuditSalt(): string | null {
  const salt = process.env.CONSENT_AUDIT_SALT;
  if (salt && salt.length >= 16) return salt;
  if (IsProd) return null;
  console.warn("[consent.audit] CONSENT_AUDIT_SALT not set — using a weak static salt for local/dev only.");
  return DEV_FALLBACK_SALT;
}

function hashValue(value: string | null | undefined, salt: string): string | null {
  if (!value) return null;
  return createHash("sha256").update(salt).update(value).digest("hex").slice(0, 32);
}

const ChoicesSchema = z.object({
  analytics: z.boolean(),
  marketing: z.boolean(),
});

type EventKind = "grant" | "update" | "withdraw";

export interface ConsentActionResult {
  ok: boolean;
  error?: { message: string };
}

async function requestIdentity() {
  const hdrs = await headers();
  const fwd = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = fwd || hdrs.get("x-real-ip") || null;
  const ua = hdrs.get("user-agent") || null;
  return { ip, ua };
}

async function currentUserAndSession(salt: string): Promise<{ userId: string | null; sessionHash: string | null }> {
  // Session hash lets us thread anonymous activity to a signed-in later
  // event, without storing the raw access token. For unauthenticated hits
  // the cookie might not exist — we log with user_id null.
  //
  // Review F2-corr: @supabase/ssr chunks large session JWTs into cookies
  // named `sb-<ref>-auth-token.0`, `.1`, ... so the previous
  // `.endsWith("-auth-token")` filter missed exactly the sessions it was
  // supposed to detect. Match the chunked pattern too.
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    const userId = data.user?.id ?? null;

    const store = await cookies();
    const AUTH_COOKIE_PATTERN = /^sb-.*-auth-token(\.\d+)?$/;
    const authCookies = store
      .getAll()
      .filter((c) => AUTH_COOKIE_PATTERN.test(c.name))
      .sort((a, b) => a.name.localeCompare(b.name));
    const joined = authCookies.map((c) => c.value).join("|");
    return { userId, sessionHash: joined ? hashValue(joined, salt) : null };
  } catch {
    return { userId: null, sessionHash: null };
  }
}

/**
 * "Could not find the table 'public.consent_log' in the schema cache" — the
 * migration hasn't been applied yet. Same pattern as the advisories data
 * layer: in dev we let the cookie write proceed with a loud one-time warning
 * (so the dev notices to apply the migration); in production we fail closed
 * because the audit row IS the compliance artefact.
 */
function isTableMissing(message: string): boolean {
  return /schema cache|relation .* does not exist/i.test(message);
}

/**
 * Attempt to write the audit row. Returns true on success.
 *
 * Review F6/F7: a prior version swallowed failures and let the caller
 * continue to set the cookie — a user could then have analytics loading
 * with no audit row proving consent. Now the outcome is surfaced to the
 * caller, which fails closed in production.
 */
async function tryWriteAuditRow(
  choices: ConsentChoices,
  event: EventKind,
): Promise<boolean> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    if (IsProd) {
      console.error(
        "[consent.audit] SUPABASE_SERVICE_ROLE_KEY not set in production — cannot write audit row. Refusing the consent write.",
      );
      return false;
    }
    console.warn("[consent.audit] SUPABASE_SERVICE_ROLE_KEY not set — skipping audit row (dev only).");
    return true;
  }
  const salt = resolveAuditSalt();
  if (!salt) {
    // Production with a missing/weak salt: fail closed (refuse the write) but
    // without crashing — the caller returns a typed error, not an Oops.
    reportError(
      "consent.audit",
      new Error("CONSENT_AUDIT_SALT is missing or <16 chars in production — refusing the consent write to avoid reversible hashes."),
    );
    return false;
  }
  try {
    const admin = createAdminClient();
    const { userId, sessionHash } = await currentUserAndSession(salt);
    const { ip, ua } = await requestIdentity();
    const { error } = await admin.from("consent_log").insert({
      user_id: userId,
      session_hash: sessionHash,
      policy_version: CONSENT_POLICY_VERSION,
      choices: choices as unknown as Json,
      event,
      user_agent_hash: hashValue(ua, salt),
      ip_hash: hashValue(ip, salt),
    });
    if (error) {
      if (isTableMissing(error.message)) {
        if (IsProd) {
          console.error(
            "[consent.audit] consent_log table missing in production — apply supabase/migrations/20261126000002_consent_log.sql. Refusing the consent write.",
          );
          return false;
        }
        console.warn(
          "[consent.audit] consent_log table missing — apply supabase/migrations/20261126000002_consent_log.sql to enable audit records. Allowing cookie write in dev only.",
        );
        return true;
      }
      console.error("[consent.audit] insert failed:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[consent.audit] insert threw:", err);
    return false;
  }
}

async function writeCookie(record: ConsentRecord): Promise<void> {
  const store = await cookies();
  store.set({
    name: CONSENT_COOKIE_NAME,
    value: serializeConsent(record),
    path: "/",
    maxAge: CONSENT_MAX_AGE_SECONDS,
    sameSite: "lax",
    secure: IsProd,
    httpOnly: false,
  });
}

function makeRecord(choices: ConsentChoices): ConsentRecord {
  return {
    v: CONSENT_POLICY_VERSION,
    ts: Date.now(),
    choices,
  };
}

async function limitByIp(): Promise<ConsentActionResult | null> {
  const { ip } = await requestIdentity();
  // Review F3-corr: when no IP is recoverable (proxy stripped headers,
  // misconfig, non-Vercel host), the previous version funnelled every caller
  // into one shared "anon" bucket. 20 writes from any one source then locked
  // everyone out of the consent flow. Fail closed in production.
  if (!ip) {
    if (IsProd) {
      console.error("[consent.ratelimit] no client IP recoverable — refusing to rate-limit against shared bucket.");
      return { ok: false, error: { message: "Couldn't verify the request source. Please try again." } };
    }
    // Dev: fine to share the dev loopback.
  }
  const identifier = ip || "anon";
  const result = await rateLimit({ bucket: "consent-write", limit: 20, window: "5 m" }, identifier);
  if (!result.success) {
    return { ok: false, error: { message: "Too many changes in a short window. Try again in a few minutes." } };
  }
  return null;
}

/**
 * Core persistence: audit first, cookie on success. If the audit fails in
 * production the whole action errors out and the cookie stays unset.
 */
async function persist(
  choices: ConsentChoices,
  event: EventKind,
): Promise<ConsentActionResult> {
  const audited = await tryWriteAuditRow(choices, event);
  if (!audited) {
    return { ok: false, error: { message: "Couldn't record your choice right now. Please try again." } };
  }
  await writeCookie(makeRecord(choices));
  revalidatePath("/", "layout");
  return { ok: true };
}

/**
 * Persist a granular choice. Called from PreferenceCenter → Save.
 * `event` classifies the row: 'grant' for first positive choice, 'update'
 * for any subsequent change.
 */
export async function saveConsent(
  input: { analytics: boolean; marketing: boolean },
  event: "grant" | "update" = "update",
): Promise<ConsentActionResult> {
  const limited = await limitByIp();
  if (limited) return limited;

  const parsed = ChoicesSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: { message: "Invalid consent choice." } };
  }
  const choices: ConsentChoices = {
    necessary: true,
    analytics: parsed.data.analytics,
    marketing: parsed.data.marketing,
  };
  return persist(choices, event);
}

/** Accept-all shortcut — matches the banner's primary button. */
export async function acceptAllConsent(): Promise<ConsentActionResult> {
  const limited = await limitByIp();
  if (limited) return limited;
  return persist(acceptAllChoices(), "grant");
}

/**
 * Reject-all. Equal-weight to Accept-all in the UI; this action records a
 * 'withdraw' event so admins see explicit refusals distinctly from an
 * earlier user later turning things off.
 */
export async function rejectAllConsent(): Promise<ConsentActionResult> {
  const limited = await limitByIp();
  if (limited) return limited;
  return persist(defaultChoices(), "withdraw");
}
