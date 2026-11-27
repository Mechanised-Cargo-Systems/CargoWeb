import { NextRequest, NextResponse } from "next/server";
import { sendEmail, isEmailConfigured } from "@/lib/email";
import { company } from "@/content/site";
import { str, isValidEmail, fieldError, readJsonBody, LIMITS } from "@/lib/apiValidation";

export async function POST(request: NextRequest) {
  if (!isEmailConfigured()) {
    return fieldError("message", "The contact form isn't configured yet. Set MAILTRAP_TOKEN.", 503);
  }

  const body = await readJsonBody(request);
  if (!body) {
    return fieldError("body", "Request body must be JSON.", 400);
  }

  const name = str(body.name, LIMITS.name);
  const email = str(body.email, LIMITS.email);
  const topic = str(body.topic, LIMITS.topic) || "General";
  const message = str(body.message, LIMITS.message);

  if (!name) {
    return fieldError("name", "Enter your name.", 422);
  }
  if (!email || !isValidEmail(email)) {
    return fieldError("email", "Enter a valid email address.", 422);
  }
  if (!message) {
    return fieldError("message", "Enter a message.", 422);
  }

  try {
    await sendEmail({
      to: company.email,
      subject: `Contact form: ${topic} — ${name}`,
      text: `New message from the website contact form.\n\nTopic: ${topic}\nFrom: ${name} <${email}>\n\n${message}`,
      replyTo: email,
    });
  } catch (error) {
    console.error("Contact email failed:", error);
    return fieldError("message", "Couldn't send your message. Try again.", 502);
  }

  return NextResponse.json({ ok: true });
}
