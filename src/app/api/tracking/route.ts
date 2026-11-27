import { NextRequest, NextResponse } from "next/server";

// Server-only — never prefix these with NEXT_PUBLIC_, or they ship to every browser.
const SINAY_API_KEY = process.env.SINAY_API_KEY;
const SINAY_API_URL = process.env.SINAY_API_URL;

// Bill of Lading / booking references are short alphanumerics. Reject anything
// else early so garbage never reaches (or gets billed against) the upstream API.
const SHIPMENT_NUMBER_RE = /^[A-Za-z0-9/_-]{4,40}$/;

const UPSTREAM_TIMEOUT_MS = 20_000;

export async function GET(request: NextRequest) {
  const shipmentNumber = request.nextUrl.searchParams.get("shipmentNumber")?.trim();

  if (!shipmentNumber) {
    return NextResponse.json({ error: "shipmentNumber query parameter is required." }, { status: 400 });
  }
  if (!SHIPMENT_NUMBER_RE.test(shipmentNumber)) {
    return NextResponse.json(
      { error: "That doesn't look like a Bill of Lading number. Check the format and try again." },
      { status: 400 },
    );
  }

  if (!SINAY_API_KEY || !SINAY_API_URL) {
    return NextResponse.json(
      { error: "Tracking service is not configured. Set SINAY_API_KEY and SINAY_API_URL." },
      { status: 503 },
    );
  }

  const upstreamUrl = `${SINAY_API_URL}?shipmentNumber=${encodeURIComponent(shipmentNumber)}`;

  try {
    const upstream = await fetch(upstreamUrl, {
      method: "GET",
      headers: {
        accept: "application/json",
        API_KEY: SINAY_API_KEY,
      },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    if (!upstream.ok) {
      // Forward the status but not the raw upstream body — it can contain
      // provider internals that don't belong in a public response. The full
      // body still goes to the server log for debugging.
      const detail = await upstream.text().catch(() => "");
      console.error(`Sinay API returned ${upstream.status}:`, detail.slice(0, 2000));
      return NextResponse.json({ error: "Tracking lookup failed." }, { status: upstream.status });
    }

    const body = await upstream.text();
    return new NextResponse(body, {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  } catch (error) {
    const timedOut = error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError");
    console.error("Sinay API request failed:", error);
    return NextResponse.json(
      { error: timedOut ? "The tracking service took too long to respond." : "Failed to reach the tracking service." },
      { status: 504 },
    );
  }
}
