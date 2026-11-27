import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/**
 * Lightweight Upstash rate-limiter factory. Shared across every portal
 * mutation that an attacker could abuse (magic-link send, signup, document
 * upload, etc.).
 *
 * **Graceful fallback:** if the Upstash env vars aren't set (first-time local
 * dev, CI, or a partial environment), we return a limiter that always allows.
 * This keeps the dev loop snappy without silently going to production with
 * rate limiting disabled — the warning-once log and the `enabled: false` flag
 * on every result both surface the gap.
 */

type LimitResult = { success: boolean; remaining: number; reset: number; enabled: boolean };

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

const redis = enabled
  ? new Redis({ url: envUrl!, token: envToken! })
  : null;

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
  const limiter = getLimiter(spec.bucket, spec.limit, spec.window);
  if (!limiter) {
    warnOnce();
    return { success: true, remaining: spec.limit, reset: 0, enabled: false };
  }
  const result = await limiter.limit(identifier);
  return { success: result.success, remaining: result.remaining, reset: result.reset, enabled: true };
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
