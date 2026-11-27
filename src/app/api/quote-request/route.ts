import { NextRequest, NextResponse } from "next/server";
import { sendEmail, isEmailConfigured } from "@/lib/email";
import { company } from "@/content/site";
import { str, isValidEmail, fieldError, readJsonBody, LIMITS } from "@/lib/apiValidation";

export async function POST(request: NextRequest) {
  if (!isEmailConfigured()) {
    return fieldError("service", "Quote requests aren't configured yet. Set MAILTRAP_TOKEN.", 503);
  }

  const body = await readJsonBody(request);
  if (!body) {
    return fieldError("body", "Request body must be JSON.", 400);
  }

  const direction = str(body.direction);
  const mode = str(body.mode);
  const serviceTitle = str(body.serviceTitle);
  const origin = str(body.origin) || "—";
  const destination = str(body.destination) || "—";
  const loadType = str(body.loadType) || "—";
  const name = str(body.name, LIMITS.name);
  const email = str(body.email, LIMITS.email);

  if (!serviceTitle) {
    return fieldError("serviceTitle", "Pick a service.", 422);
  }
  if (!name) {
    return fieldError("name", "Enter your name.", 422);
  }
  if (!email || !isValidEmail(email)) {
    return fieldError("email", "Enter a valid email address.", 422);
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
    return fieldError("email", "Couldn't send the request. Try again.", 502);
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
