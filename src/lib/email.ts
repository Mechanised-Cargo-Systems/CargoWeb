import { MailtrapClient } from "mailtrap";
import { reportMessage } from "@/lib/observability";

/**
 * Transactional email via Mailtrap.
 *
 * Two deployment modes:
 *   - LIVE SENDING: set MAILTRAP_TOKEN. Emails go to real recipients. For
 *     production, the sender domain in MAIL_FROM must be verified in Mailtrap.
 *   - SANDBOX / TEST INBOX: set MAILTRAP_SANDBOX=true AND MAILTRAP_INBOX_ID to a
 *     valid test-inbox id. Mail is routed to Mailtrap's test inbox instead of
 *     real recipients — for local/dev so a stray /contact test doesn't blast
 *     strangers.
 *
 * Safety (audit must-fix): sandbox is now gated on an EXPLICIT MAILTRAP_SANDBOX
 * flag and is REFUSED in production. Previously a lone, stray MAILTRAP_INBOX_ID
 * in the prod env silently diverted every status/message/contact/quote email to
 * a test inbox while still returning success — i.e. all production mail quietly
 * vanished. Now a leftover inbox id in prod has no effect, and a sandbox request
 * in prod is logged and ignored.
 *
 * The public `sendEmail` signature is unchanged, so every caller keeps working.
 */

const TOKEN = process.env.MAILTRAP_TOKEN;
const INBOX_ID = process.env.MAILTRAP_INBOX_ID;
const SANDBOX_REQUESTED = process.env.MAILTRAP_SANDBOX === "true";

const MAIL_FROM = process.env.MAIL_FROM || "Mechanised Cargo Systems <noreply@mechanisedcargo.com>";

export function isEmailConfigured(): boolean {
  return Boolean(TOKEN);
}

let client: MailtrapClient | null = null;
function getClient(): MailtrapClient {
  if (!client) {
    const inboxId = INBOX_ID ? Number(INBOX_ID) : NaN;
    const isProd = process.env.NODE_ENV === "production";

    if (SANDBOX_REQUESTED && isProd) {
      reportMessage(
        "email.config",
        "MAILTRAP_SANDBOX=true in production — ignoring and sending live, so real mail is not silently swallowed.",
      );
    }

    const useSandbox = SANDBOX_REQUESTED && !isProd && Number.isFinite(inboxId);

    client = new MailtrapClient({
      token: TOKEN!,
      ...(useSandbox ? { sandbox: true, testInboxId: inboxId } : {}),
    });
  }
  return client;
}

/**
 * Accept both "Display Name <email@domain>" and plain "email@domain" in
 * MAIL_FROM. Mailtrap's SDK wants a structured { email, name? } object; the
 * public .env.example uses the human-readable format so people recognise it.
 */
function parseAddress(value: string): { email: string; name?: string } {
  const match = /^\s*(.*?)\s*<(.+?)>\s*$/.exec(value);
  if (match) return { name: match[1] || undefined, email: match[2] };
  return { email: value.trim() };
}

interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  /** Optional Reply-To — used when a user is replying to a contact-form message. */
  replyTo?: string;
}

export async function sendEmail({ to, subject, text, replyTo }: SendEmailInput) {
  if (!TOKEN) {
    throw new Error("Email service is not configured. Set MAILTRAP_TOKEN.");
  }

  const result = await getClient().send({
    from: parseAddress(MAIL_FROM),
    to: [parseAddress(to)],
    subject,
    text,
    // Categorises the send in the Mailtrap dashboard — handy later for
    // per-category deliverability metrics.
    category: "transactional",
    ...(replyTo ? { headers: { "Reply-To": replyTo } } : {}),
  });

  if (!result.success) {
    // Mailtrap returns a { success: false, errors } shape rather than
    // throwing — surface it as a thrown Error so the existing caller
    // try/catch blocks continue to work identically.
    throw new Error(`Mailtrap send failed: ${JSON.stringify(result)}`);
  }
  return result;
}
