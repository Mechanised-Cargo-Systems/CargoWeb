import { NextResponse } from "next/server";
import { EMAIL_MAX_LENGTH, isValidEmail } from "./email-validate";

/**
 * Shared server-side validation for API routes. Every route accepts untrusted
 * input, so everything here is defensive: strings are trimmed AND capped (a
 * 10MB "message" should never reach the email provider), numbers must be
 * finite (NaN/Infinity both pass `typeof === "number"`), and enums are checked
 * against explicit allowlists.
 *
 * `isValidEmail` lives in `./email-validate.ts` (no `next/server` import) so
 * client components like Footer can import it without pulling server code
 * into the client bundle; we re-export it here so existing API route imports
 * keep working.
 */

/** Hard caps on user-supplied field lengths. */
export const LIMITS = {
  name: 200,
  email: EMAIL_MAX_LENGTH, // RFC 5321 maximum address length
  topic: 120,
  message: 5000,
  shortField: 300,
} as const;

/** Coerce unknown input to a trimmed, length-capped string ("" if not a string). */
export function str(value: unknown, maxLength: number = LIMITS.shortField): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export { isValidEmail };

/** Enum guard against an explicit allowlist. */
export function isOneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value);
}

/** Returns the value as a finite number, or undefined for anything else (NaN, Infinity, strings…). */
export function finiteNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/** Standard error response shape every route returns: { error: { field, message } }. */
export function fieldError(field: string, message: string, status: number): NextResponse {
  return NextResponse.json({ error: { field, message } }, { status });
}

/**
 * Parse the request body as JSON, or null when it's missing/malformed.
 * Callers turn null into a 400 via `fieldError("body", …)`.
 */
export async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return typeof body === "object" && body !== null ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
