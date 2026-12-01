/**
 * Shared cached-JSON fetch for the dashboard's free external data sources
 * (markets, weather, holidays). One place for the pattern each of them copied:
 * `fetch` + a per-source `revalidate` cache window + a 5s timeout + "return
 * null on any failure" (non-2xx, timeout, network error, malformed JSON) so the
 * caller only has one branch — null means "this source is down right now".
 */
export async function fetchJsonCached<T>(
  url: string,
  opts: { revalidate: number; timeoutMs?: number },
): Promise<T | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(opts.timeoutMs ?? 5_000),
      next: { revalidate: opts.revalidate },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
