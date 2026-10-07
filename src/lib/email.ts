import { Resend } from "resend";

// Server-only — never prefix with NEXT_PUBLIC_.
const RESEND_API_KEY = process.env.RESEND_API_KEY;
// Resend requires a verified sending domain for production; falls back to
// their shared sandbox address until MAIL_FROM is set to one on a domain
// you've verified in the Resend dashboard.
const MAIL_FROM = process.env.MAIL_FROM || "Mechanised Cargo Systems <onboarding@resend.dev>";

export function isEmailConfigured(): boolean {
  return Boolean(RESEND_API_KEY);
}

let client: Resend | null = null;
function getClient(): Resend {
  if (!client) client = new Resend(RESEND_API_KEY);
  return client;
}

interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}

export async function sendEmail({ to, subject, text, replyTo }: SendEmailInput) {
  if (!RESEND_API_KEY) {
    throw new Error("Email service is not configured. Set RESEND_API_KEY.");
  }
  const result = await getClient().emails.send({ from: MAIL_FROM, to, subject, text, replyTo });
  if (result.error) {
    throw new Error(result.error.message);
  }
  return result;
}
