/**
 * Shared client-side fetch helper. Guarantees three things every form in the
 * app relies on, so no user is ever left on an infinite spinner or a blank
 * failure:
 *
 * 1. Every request times out (default 15s) instead of hanging forever.
 * 2. Error responses are parsed defensively — a 500 that returns HTML instead
 *    of JSON still produces a readable message, never an unhandled throw.
 * 3. Failures always surface as an ApiError with a human-readable `message`
 *    (and `field` when the server named the offending input).
 */

export class ApiError extends Error {
  readonly status: number | null;
  readonly field: string | null;
  /** True for timeouts and transient server errors where a retry may help. */
  readonly retryable: boolean;

  constructor(message: string, options: { status?: number | null; field?: string | null; retryable?: boolean } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = options.status ?? null;
    this.field = options.field ?? null;
    this.retryable = options.retryable ?? false;
  }
}

const DEFAULT_TIMEOUT_MS = 15_000;

interface ErrorBody {
  error?: { field?: string; message?: string } | string;
}

function messageFrom(body: ErrorBody | null, fallback: string): { message: string; field: string | null } {
  if (body && typeof body.error === "string") return { message: body.error, field: null };
  if (body && typeof body.error === "object" && body.error) {
    return { message: body.error.message ?? fallback, field: body.error.field ?? null };
  }
  return { message: fallback, field: null };
}

const RETRYABLE_STATUSES = new Set([408, 429, 500, 502, 503, 504]);

/**
 * POST a JSON payload and return the parsed JSON response.
 * Throws ApiError for every failure mode (validation, server, timeout, offline).
 */
export async function postJson<T>(
  url: string,
  payload: unknown,
  { timeoutMs = DEFAULT_TIMEOUT_MS, fallbackError = "Something went wrong. Try again." }: { timeoutMs?: number; fallbackError?: string } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw toNetworkError(error);
  }

  const body = (await response.json().catch(() => null)) as (ErrorBody & T) | null;

  if (!response.ok) {
    const { message, field } = messageFrom(body, fallbackError);
    throw new ApiError(message, { status: response.status, field, retryable: RETRYABLE_STATUSES.has(response.status) });
  }
  if (body === null) {
    throw new ApiError(fallbackError, { status: response.status });
  }
  return body;
}

/** Map low-level fetch failures (timeout, offline, DNS…) to a readable ApiError. */
function toNetworkError(error: unknown): ApiError {
  if (error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError")) {
    return new ApiError("The request timed out. Check your connection and try again.", { retryable: true });
  }
  return new ApiError("Network error — check your connection and try again.", { retryable: true });
}
