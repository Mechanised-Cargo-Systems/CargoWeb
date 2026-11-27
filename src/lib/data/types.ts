/**
 * Shared shape every operational-data fetcher returns. `stale === true` means
 * the primary source failed and we served the last-cached snapshot instead —
 * the UI should show this transparently with a "data stale" badge rather
 * than pretending everything's fresh.
 */
export type FetchOutcome<T> =
  | { ok: true; data: T; fetchedAt: string; stale: false }
  | { ok: true; data: T; fetchedAt: string; stale: true; reason: string }
  | { ok: false; error: string };

/** Build a successful outcome with the current timestamp. */
export function freshOutcome<T>(data: T): FetchOutcome<T> {
  return { ok: true, data, fetchedAt: new Date().toISOString(), stale: false };
}

export function errorOutcome<T>(error: string): FetchOutcome<T> {
  return { ok: false, error };
}
