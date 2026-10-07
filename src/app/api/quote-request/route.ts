import { NextRequest, NextResponse } from "next/server";
import { sendEmail, isEmailConfigured } from "@/lib/email";
import { company } from "@/content/site";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface QuoteRequestBody {
  direction?: unknown;
  mode?: unknown;
  serviceTitle?: unknown;
  origin?: unknown;
  destination?: unknown;
  loadType?: unknown;
  name?: unknown;
  email?: unknown;
}

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: NextRequest) {
  if (!isEmailConfigured()) {
    return NextResponse.json(
      { error: { field: "service", message: "Quote requests aren't configured yet. Set RESEND_API_KEY." } },
      { status: 503 },
    );
  }

  let body: QuoteRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: { field: "body", message: "Request body must be JSON." } }, { status: 400 });
  }

  const direction = str(body.direction);
  const mode = str(body.mode);
  const serviceTitle = str(body.serviceTitle);
  const origin = str(body.origin) || "—";
  const destination = str(body.destination) || "—";
  const loadType = str(body.loadType) || "—";
  const name = str(body.name);
  const email = str(body.email);

  if (!serviceTitle) {
    return NextResponse.json({ error: { field: "serviceTitle", message: "Pick a service." } }, { status: 422 });
  }
  if (!name) {
    return NextResponse.json({ error: { field: "name", message: "Enter your name." } }, { status: 422 });
  }
  if (!email || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: { field: "email", message: "Enter a valid email address." } }, { status: 422 });
  }

  const summaryLines = [
    `Service: ${serviceTitle}`,
    `Direction: ${direction}`,
    `Mode: ${mode}`,
    `Origin: ${origin}`,
    `Destination: ${destination}`,
    `Container / load: ${loadType}`,
    `Contact: ${name} <${email}>`,
  ];

  try {
    await sendEmail({
      to: company.email,
      subject: `Quote request: ${serviceTitle}`,
      text: `New quote request from the website.\n\n${summaryLines.join("\n")}`,
      replyTo: email,
    });
  } catch (error) {
    console.error("Quote request email failed:", error);
    return NextResponse.json({ error: { field: "email", message: "Couldn't send the request. Try again." } }, { status: 502 });
  }

  // Best-effort confirmation copy — the request above already reached the
  // team, so a failure here shouldn't turn into an error response.
  try {
    await sendEmail({
      to: email,
      subject: `We've received your quote request — ${company.name}`,
      text: `Hi ${name},\n\nThanks for your request. Our team will follow up by email shortly.\n\n${summaryLines.join("\n")}\n\n${company.name}\n${company.email}`,
    });
  } catch (error) {
    console.error("Quote request confirmation email failed:", error);
  }

  return NextResponse.json({ ok: true });
}
