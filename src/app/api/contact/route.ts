import { NextRequest, NextResponse } from "next/server";
import { sendEmail, isEmailConfigured } from "@/lib/email";
import { company } from "@/content/site";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ContactBody {
  name?: unknown;
  email?: unknown;
  topic?: unknown;
  message?: unknown;
}

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: NextRequest) {
  if (!isEmailConfigured()) {
    return NextResponse.json(
      { error: { field: "message", message: "The contact form isn't configured yet. Set RESEND_API_KEY." } },
      { status: 503 },
    );
  }

  let body: ContactBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: { field: "body", message: "Request body must be JSON." } }, { status: 400 });
  }

  const name = str(body.name);
  const email = str(body.email);
  const topic = str(body.topic) || "General";
  const message = str(body.message);

  if (!name) {
    return NextResponse.json({ error: { field: "name", message: "Enter your name." } }, { status: 422 });
  }
  if (!email || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: { field: "email", message: "Enter a valid email address." } }, { status: 422 });
  }
  if (!message) {
    return NextResponse.json({ error: { field: "message", message: "Enter a message." } }, { status: 422 });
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
    return NextResponse.json({ error: { field: "message", message: "Couldn't send your message. Try again." } }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
