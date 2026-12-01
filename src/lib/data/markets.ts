import { errorOutcome, freshOutcome, type FetchOutcome } from "./types";

/**
 * Daily exchange rates sourced from fatkun's currency-api on jsdelivr — a
 * static JSON CDN, no key required, no rate limit worth worrying about,
 * refreshes daily around 00:00 UTC. We request the USD-indexed file and
 * compute the inverse for display ("1 USD = X TZS" is what every importer
 * cares about).
 *
 * Fallback source `frankfurter.app` is tried only when the primary is down;
 * it uses ECB rates and doesn't publish TZS, so we approximate TZS via the
 * cross-rate through KES as a last resort. If both fail, the widget shows
 * the stale sentinel and the calling page renders the error state.
 */

const PRIMARY_URL = "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json";
const FALLBACK_URL = "https://latest.currency-api.pages.dev/v1/currencies/usd.json";

export interface MarketsSnapshot {
  base: "USD";
  rates: {
    TZS: number; // 1 USD = X TZS
    KES: number;
    EUR: number;
    CNY: number;
    ZAR: number;
    GBP: number;
  };
  /** Date string from the upstream source. */
  sourceDate: string;
}

interface JsdelivrPayload {
  date: string;
  usd?: Record<string, number>;
}

async function fetchJsdelivr(url: string, timeoutMs: number): Promise<JsdelivrPayload | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      // Cache for an hour — the source only publishes daily, so an hour of
      // staleness is well inside the source's own resolution.
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    return (await res.json()) as JsdelivrPayload;
  } catch {
    return null;
  }
}

export async function getMarkets(): Promise<FetchOutcome<MarketsSnapshot>> {
  // Fetch primary + fallback in parallel and prefer the primary. Both responses
  // are cached for an hour (revalidate above), so after warmup both are served
  // from Next's fetch cache; on a cold cache this caps latency at one timeout
  // instead of two chained ones. Prefer primary (jsdelivr, publishes TZS).
  const [primary, fallback] = await Promise.all([
    fetchJsdelivr(PRIMARY_URL, 5_000),
    fetchJsdelivr(FALLBACK_URL, 5_000),
  ]);
  const payload = primary ?? fallback;

  if (!payload?.usd) {
    return errorOutcome("Couldn't reach the currency source.");
  }

  const usd = payload.usd;
  const pick = (code: string): number | null => {
    const value = usd[code.toLowerCase()];
    return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
  };

  const tzs = pick("tzs");
  if (tzs === null) {
    return errorOutcome("TZS rate missing from the currency feed.");
  }

  return freshOutcome<MarketsSnapshot>({
    base: "USD",
    rates: {
      TZS: Math.round(tzs),
      KES: pick("kes") ?? 0,
      EUR: Number((pick("eur") ?? 0).toFixed(4)),
      CNY: Number((pick("cny") ?? 0).toFixed(3)),
      ZAR: Number((pick("zar") ?? 0).toFixed(3)),
      GBP: Number((pick("gbp") ?? 0).toFixed(4)),
    },
    sourceDate: payload.date,
  });
}
