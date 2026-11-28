/**
 * Isomorphic email validator — same regex + RFC 5321 length cap everywhere.
 *
 * Lives in its own file because both client (Footer newsletter) and server
 * (API route validators) need it, and apiValidation.ts imports `NextResponse`
 * from `next/server` which Turbopack refuses to pull into a client bundle.
 */

/** RFC 5321 maximum address length. */
export const EMAIL_MAX_LENGTH = 254;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: string): boolean {
  return value.length <= EMAIL_MAX_LENGTH && EMAIL_RE.test(value);
}
