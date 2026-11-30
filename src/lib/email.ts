import { MailtrapClient } from "mailtrap";

/**
 * Transactional email via Mailtrap.
 *
 * Two deployment modes, auto-selected from env:
 *   - LIVE SENDING: set MAILTRAP_TOKEN. Emails go through
 *     https://send.api.mailtrap.io to real recipients. For production, the
 *     sender domain in MAIL_FROM must be verified in your Mailtrap account.
 *   - SANDBOX / TEST INBOX: also set MAILTRAP_INBOX_ID. Emails never leave
 *     Mailtrap's test inbox — ideal for development so a stray `/contact`
 *     test doesn't blast real strangers.
 *
 * The public `sendEmail` signature is unchanged from the previous Resend
 * implementation, so every caller (/api/contact, /api/quote-request,
 * portal magic-link courtesy copy) keeps working with no edits.
 */

const TOKEN = process.env.MAILTRAP_TOKEN;
const INBOX_ID = process.env.MAILTRAP_INBOX_ID;

const MAIL_FROM = process.env.MAIL_FROM || "Mechanised Cargo Systems <noreply@mechanisedcargo.com>";

export function isEmailConfigured(): boolean {
  return Boolean(TOKEN);
}

let client: MailtrapClient | null = null;
function getClient(): MailtrapClient {
  if (!client) {
    client = new MailtrapClient({
      token: TOKEN!,
      // Sandbox mode is auto-detected from MAILTRAP_INBOX_ID. The Mailtrap
      // SDK re-routes `send(...)` to the test inbox instead of live sending
      // when both flags are set together.
      ...(INBOX_ID
        ? { sandbox: true, testInboxId: Number(INBOX_ID) }
        : {}),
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
