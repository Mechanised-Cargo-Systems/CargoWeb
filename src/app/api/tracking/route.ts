import { NextRequest, NextResponse } from "next/server";

// Server-only — never prefix these with NEXT_PUBLIC_, or they ship to every browser.
const SINAY_API_KEY = process.env.SINAY_API_KEY;
const SINAY_API_URL = process.env.SINAY_API_URL;

export async function GET(request: NextRequest) {
  const shipmentNumber = request.nextUrl.searchParams.get("shipmentNumber")?.trim();

  if (!shipmentNumber) {
    return NextResponse.json({ error: "shipmentNumber query parameter is required." }, { status: 400 });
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
    });

    const body = await upstream.text();

    return new NextResponse(body, {
      status: upstream.status,
      headers: { "content-type": "application/json" },
    });
  } catch (error) {
    console.error("Sinay API request failed:", error);
    return NextResponse.json({ error: "Failed to reach the tracking service." }, { status: 502 });
  }
}
