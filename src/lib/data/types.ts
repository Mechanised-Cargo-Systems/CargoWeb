/**
 * Shared shape every operational-data fetcher returns. Two states only:
 * `ok: true` with data + the fetch timestamp, or `ok: false` with an error
 * message. There is no "serve a stale snapshot" path in the current UI; if
 * one is added later, extend the union and add the matching constructor.
 */
export type FetchOutcome<T> =
  | { ok: true; data: T; fetchedAt: string }
  | { ok: false; error: string };

/** Build a successful outcome with the current timestamp. */
export function freshOutcome<T>(data: T): FetchOutcome<T> {
  return { ok: true, data, fetchedAt: new Date().toISOString() };
}

export function errorOutcome<T>(error: string): FetchOutcome<T> {
  return { ok: false, error };
}
