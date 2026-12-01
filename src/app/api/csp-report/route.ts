import { NextResponse, type NextRequest } from "next/server";

// Public endpoint — browsers POST CSP violation reports here (unauthenticated).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * CSP violation collector.
 *
 * The CSP currently ships as Content-Security-Policy-Report-Only with a
 * `report-uri` pointing here, so the browser reports what the policy WOULD have
 * blocked without actually blocking it. Watch these log lines across the real
 * pages (home, quote with Mapbox, /network map, portal dashboard, PDF tools);
 * once they're quiet, flip the header name to `Content-Security-Policy` in
 * next.config.ts to enforce.
 *
 * Reports are logged (console.warn, not console.error) so they land in the
 * Vercel function logs for review without flooding Sentry issues — a single
 * misconfigured page can emit many violations.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = (await request.json()) as unknown;
    // report-uri sends `{ "csp-report": {...} }`; the newer Reporting API sends
    // an array of `{ body: {...} }`. Normalise both.
    const raw = Array.isArray(body)
      ? body.map((r) => (r as { body?: unknown }).body ?? r)
      : [(body as { "csp-report"?: unknown })["csp-report"] ?? body];

    for (const r of raw) {
      if (!r || typeof r !== "object") continue;
      const rep = r as Record<string, unknown>;
      const directive = rep["violated-directive"] ?? rep["effectiveDirective"] ?? rep["violatedDirective"] ?? "?";
      const blocked = rep["blocked-uri"] ?? rep["blockedURL"] ?? "?";
      const doc = rep["document-uri"] ?? rep["documentURL"] ?? "?";
      console.warn(`[csp-report] ${String(directive)} blocked ${String(blocked)} on ${String(doc)}`);
    }
  } catch {
    // Malformed report — ignore; this endpoint must never error a browser beacon.
  }
  return new NextResponse(null, { status: 204 });
}
