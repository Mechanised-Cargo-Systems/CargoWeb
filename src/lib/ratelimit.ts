import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/**
 * Lightweight Upstash rate-limiter factory. Shared across every portal
 * mutation that an attacker could abuse (magic-link send, signup, document
 * upload, etc.).
 *
 * **Graceful fallback:** if the Upstash env vars aren't set (first-time local
 * dev, CI, or a partial environment), we return a limiter that always allows
 * and `warnOnce()` surfaces the gap in the server log.
 */

type LimitResult = { success: boolean; reset: number };

const envUrl = process.env.UPSTASH_REDIS_REST_URL;
const envToken = process.env.UPSTASH_REDIS_REST_TOKEN;
const enabled = Boolean(envUrl && envToken);

let warned = false;
function warnOnce() {
  if (warned) return;
  warned = true;
  if (process.env.NODE_ENV !== "production") {
    console.warn(
      "[ratelimit] UPSTASH_REDIS_REST_URL/TOKEN not set — rate limiting disabled in this environment.",
    );
  } else {
    // In production this is a real problem; log loud and let ops catch it.
    console.error(
      "[ratelimit] UPSTASH env vars missing in production — every call will be allowed. Fix immediately.",
    );
  }
}

let warnedUnreachable = false;
function warnUnreachable(error: unknown) {
  if (warnedUnreachable) return;
  warnedUnreachable = true;
  // This is distinct from warnOnce() above: env vars ARE present, but the
  // actual Redis call failed — wrong token, wrong URL/region, project
  // swapped to a new Upstash account with a typo'd key, a transient outage.
  // Every caller of rateLimit() (signup, signin, upload, messages, email
  // change, consent writes) used to let this throw straight through the
  // server action into Next's uncaught-error boundary — a credentials typo
  // in Upstash shouldn't be able to 500 every rate-limited action in the app.
  console.error("[ratelimit] Upstash call failed — failing OPEN (allowing the request). Fix the credentials:", error);
}

let redis: Redis | null = null;
if (enabled) {
  try {
    redis = new Redis({
      url: envUrl!,
      token: envToken!,
      // Cap retries: @upstash/redis defaults to 5 attempts with exponential
      // backoff, so a valid-looking-but-wrong REST URL/token blocks every
      // protected mutation (upload, message, auth) for multiple seconds before
      // failing open. One retry keeps a transient blip covered without the
      // multi-second stall.
      retry: { retries: 1 },
    });
  } catch (error) {
    // @upstash/redis validates the URL at construction and THROWS on a bad
    // one — most commonly when UPSTASH_REDIS_REST_URL was set to the native
    // `redis://...:6379` connection string instead of the `https://...upstash.io`
    // REST endpoint (the Upstash dashboard shows the two separately, and only
    // the REST pair works with @upstash/redis). This runs at module top level,
    // so an uncaught throw here crashes EVERY route that imports this file —
    // document upload included — at import time, before the try/catch inside
    // rateLimit() can ever run. Fail open loudly instead; rate limiting stays
    // disabled until the REST credentials are corrected.
    console.error(
      "[ratelimit] Upstash Redis client construction failed — rate limiting DISABLED. " +
      "UPSTASH_REDIS_REST_URL must be the https:// REST endpoint (NOT redis://host:6379) " +
      "and UPSTASH_REDIS_REST_TOKEN the REST token:",
      error,
    );
    redis = null;
  }
}

const limiters = new Map<string, Ratelimit>();

/**
 * Build or reuse a limiter keyed by (bucket, limit, window). Buckets are
 * logical names ("magic-link", "upload", "request-create"); same bucket
 * across callers = same budget per identifier.
 */
function getLimiter(bucket: string, limit: number, window: `${number} ${"s" | "m" | "h" | "d"}`): Ratelimit | null {
  if (!redis) return null;
  const key = `${bucket}:${limit}:${window}`;
  const existing = limiters.get(key);
  if (existing) return existing;
  const next = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(limit, window),
    analytics: false,
    prefix: `rl:${bucket}`,
  });
  limiters.set(key, next);
  return next;
}

export interface RateLimitSpec {
  bucket: string;
  limit: number;
  window: `${number} ${"s" | "m" | "h" | "d"}`;
}

export async function rateLimit(spec: RateLimitSpec, identifier: string): Promise<LimitResult> {
  let limiter: Ratelimit | null;
  try {
    limiter = getLimiter(spec.bucket, spec.limit, spec.window);
  } catch (error) {
    // getLimiter → new Ratelimit() can throw if the Redis client or its
    // config is in a bad state. Never let that crash the calling action.
    warnUnreachable(error);
    return { success: true, reset: 0 };
  }
  if (!limiter) {
    warnOnce();
    return { success: true, reset: 0 };
  }
  try {
    // Race the limit check against a hard timeout. Even with retries capped,
    // a wrong/slow Upstash endpoint shouldn't add latency to a user mutation —
    // if the limiter can't answer in ~1s, fail open rather than make the user
    // wait. A rejecting race sentinel keeps the fail-open path identical.
    const result = await Promise.race([
      limiter.limit(identifier),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("ratelimit timeout")), 1000)),
    ]);
    if (!result.success) await recordHit(spec.bucket, identifier);
    return { success: result.success, reset: result.reset };
  } catch (error) {
    // Credentials present but the call failed or timed out — never let a rate
    // limiter outage turn into a 500 (or multi-second stall) for the feature
    // it was protecting.
    warnUnreachable(error);
    return { success: true, reset: 0 };
  }
}

export interface DualRateLimitResult {
  ok: boolean;
  /** Reset time (unix ms) of the axis that tripped; 0 when ok. */
  retryAfter: number;
}

/**
 * Dual-axis (per-email + per-IP) rate limit — the shape every auth flow needs.
 * Dedups the identical Promise.all + "which axis tripped" block that was copied
 * across signup / signin / password-reset / email-change. Buckets are
 * `${prefix}:email` and `${prefix}:ip` (keep them listed in
 * KNOWN_RATE_LIMIT_BUCKETS). The caller owns the user-facing wording so each
 * flow keeps its own copy.
 */
export async function dualRateLimit(opts: {
  prefix: string;
  emailLimit: number;
  ipLimit: number;
  window: RateLimitSpec["window"];
  email: string;
  ip: string;
}): Promise<DualRateLimitResult> {
  const [perEmail, perIp] = await Promise.all([
    rateLimit({ bucket: `${opts.prefix}:email`, limit: opts.emailLimit, window: opts.window }, opts.email),
    rateLimit({ bucket: `${opts.prefix}:ip`, limit: opts.ipLimit, window: opts.window }, opts.ip),
  ]);
  const limited = !perEmail.success ? perEmail : !perIp.success ? perIp : null;
  return limited ? { ok: false, retryAfter: limited.reset } : { ok: true, retryAfter: 0 };
}

// ── Tier 2 #23: per-identifier visibility for debugging ─────────────────────
//
// @upstash/ratelimit's own Redis keys are an internal implementation detail
// (and differ by algorithm), so rather than parse them we keep our own
// small, app-owned record of denials under a key format we control. A flat
// 24h TTL (independent of each bucket's actual window) is deliberate — this
// is a debugging aid ("was this identifier rate-limited recently?"), not a
// precise reset-time oracle; the `reset` field already in LimitResult covers
// the precise case for the caller that got denied.

const ADMIN_VISIBILITY_TTL_SECONDS = 24 * 60 * 60;

/** Every bucket name used anywhere in the app. Update when adding a new
 *  `rateLimit()` call site — the admin lookup page can only check buckets
 *  it knows about. */
export const KNOWN_RATE_LIMIT_BUCKETS = [
  "auth:signup:email", "auth:signup:ip",
  "auth:signin:email", "auth:signin:ip",
  "auth:reset:email", "auth:reset:ip",
  "auth:resend:email",
  "settings:email-change:email", "settings:email-change:ip",
  "upload:user",
  "message:user",
  "consent-write",
] as const;

async function recordHit(bucket: string, identifier: string): Promise<void> {
  if (!redis) return;
  try {
    await redis.set(`admin:limited:${bucket}:${identifier}`, Date.now(), { ex: ADMIN_VISIBILITY_TTL_SECONDS });
  } catch (err) {
    console.warn("[ratelimit.recordHit]", err);
  }
}

type KnownBucket = (typeof KNOWN_RATE_LIMIT_BUCKETS)[number];

export interface RecentLimitHit {
  bucket: KnownBucket;
  limitedAtMs: number;
}

/** For the admin "was this identifier rate-limited?" lookup. Checks every
 *  known bucket for this exact identifier string — an admin typing an email
 *  won't surface a hit recorded under that user's UUID (upload/message
 *  buckets key on user id, not email), which is a real limitation of having
 *  several identifier schemes; good enough for a debugging aid. */
export async function getRecentLimitHits(identifier: string): Promise<RecentLimitHit[]> {
  if (!redis) return [];
  try {
    const results = await Promise.all(
      KNOWN_RATE_LIMIT_BUCKETS.map(async (bucket) => {
        const value = await redis!.get<number>(`admin:limited:${bucket}:${identifier}`).catch(() => null);
        return value ? { bucket, limitedAtMs: value } : null;
      }),
    );
    return results.filter((r): r is RecentLimitHit => r !== null).sort((a, b) => b.limitedAtMs - a.limitedAtMs);
  } catch (error) {
    // Admin debugging aid — a Redis hiccup here must not Oops the admin page.
    console.error("[ratelimit.getRecentLimitHits]", error);
    return [];
  }
}

/**
 * Human-readable time remaining until the window resets. Used for the
 * "try again in 12 minutes" fallback copy.
 */
export function formatResetDelta(resetUnixMs: number): string {
  const seconds = Math.max(0, Math.ceil((resetUnixMs - Date.now()) / 1000));
  if (seconds < 60) return `${seconds} second${seconds === 1 ? "" : "s"}`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  const hours = Math.ceil(minutes / 60);
  return `${hours} hour${hours === 1 ? "" : "s"}`;
}
