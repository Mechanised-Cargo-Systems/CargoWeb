"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { rateLimit, formatResetDelta } from "@/lib/ratelimit";
import { baseURL } from "@/content/site";

/**
 * Discriminated result union — every action returns a typed outcome rather
 * than throwing, so the UI can branch on `ok` vs `error` without parsing
 * strings. Field-level errors use `field`; global errors leave it null.
 */
export type ActionResult<T = null> =
  | { ok: true; data: T }
  | { ok: false; error: { message: string; field?: string } };

// ── Shared helpers ────────────────────────────────────────────────────────────

/**
 * Build the auth callback URL from the live request headers rather than
 * baseURL — dev clicks land at localhost, prod clicks land at production,
 * no env juggling. Still falls back to baseURL if proxy headers are absent.
 * The `nextParam` is where the user lands after the callback redeems the
 * magic link; non-portal paths are coerced to /portal/dashboard so a
 * poisoned `next` can't bounce the user off-site.
 */
async function callbackUrl(nextParam?: string): Promise<string> {
  const hdrs = await headers();
  const host = hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") ?? (host?.includes("localhost") ? "http" : "https");
  const origin = host ? `${proto}://${host}` : baseURL;
  const safeNext =
    nextParam && nextParam.startsWith("/portal") && !nextParam.includes("..") ? nextParam : "/portal/dashboard";
  return `${origin}/portal/auth/callback?next=${encodeURIComponent(safeNext)}`;
}

async function clientIp(): Promise<string> {
  const hdrs = await headers();
  return hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || hdrs.get("x-real-ip") || "unknown";
}

function devDetail(error: { message: string }): string {
  return process.env.NODE_ENV !== "production" ? ` (Supabase: ${error.message})` : "";
}

// ── Schemas ───────────────────────────────────────────────────────────────────

const EmailSchema = z.string().trim().toLowerCase().min(5).max(254).email("Enter a valid email address.");
const PasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password is too long.");

const SignUpSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
  next: z.string().trim().max(500).optional(),
});

const SignInSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1, "Enter your password.").max(128),
  next: z.string().trim().max(500).optional(),
});

const ForgotSchema = z.object({ email: EmailSchema });

const ResetSchema = z.object({
  password: PasswordSchema,
});

// ── Sign up ───────────────────────────────────────────────────────────────────

/**
 * Create a new account. Supabase sends a confirmation email (because
 * "Confirm email" is enabled in the project's Auth settings) — the user
 * clicks the link, lands at /portal/auth/callback, their account is
 * activated and a session is set. From then on they sign in with just
 * email + password.
 */
export async function signUp(formData: FormData): Promise<ActionResult<{ email: string; needsConfirmation: boolean }>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: { message: "Sign-up is being configured — try again shortly." } };
  }

  const parsed = SignUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") || undefined,
  });
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return { ok: false, error: { message: first?.message ?? "Invalid input.", field: String(first?.path?.[0] ?? "") } };
  }
  const { email, password, next } = parsed.data;

  // Rate-limit per email + per IP — same dual-axis defence as before.
  const [perEmail, perIp] = await Promise.all([
    rateLimit({ bucket: "auth:signup:email", limit: 3, window: "1 h" }, email),
    rateLimit({ bucket: "auth:signup:ip", limit: 10, window: "1 h" }, await clientIp()),
  ]);
  const limited = !perEmail.success ? perEmail : !perIp.success ? perIp : null;
  if (limited) {
    return { ok: false, error: { message: `Too many sign-up attempts. Try again in ${formatResetDelta(limited.reset)}.` } };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: await callbackUrl(next) },
  });
  if (error) {
    console.error("[auth.signUp]", error.message);
    // Mapping Supabase's native codes to friendly copy.
    if (/already registered/i.test(error.message) || error.code === "user_already_exists") {
      return { ok: false, error: { message: "That email is already registered — try signing in, or use 'Forgot password'." } };
    }
    return { ok: false, error: { message: `We couldn't create your account. Try again, or email us.${devDetail(error)}` } };
  }

  // When email confirmation is required, Supabase returns `data.user` with
  // `email_confirmed_at = null` and no active session. We tell the user to
  // check their inbox. If confirmation is OFF in Supabase settings, the
  // session is already live — we redirect them straight in.
  const needsConfirmation = !data.session;
  return { ok: true, data: { email, needsConfirmation } };
}

// ── Sign in ───────────────────────────────────────────────────────────────────

export async function signIn(formData: FormData): Promise<ActionResult<{ next: string }>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: { message: "Sign-in is being configured — try again shortly." } };
  }

  const parsed = SignInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") || undefined,
  });
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return { ok: false, error: { message: first?.message ?? "Invalid input.", field: String(first?.path?.[0] ?? "") } };
  }
  const { email, password, next } = parsed.data;

  // Per-email rate-limit prevents password-guessing from blowing through an
  // account; per-IP limit stops the same attacker hopping emails.
  const [perEmail, perIp] = await Promise.all([
    rateLimit({ bucket: "auth:signin:email", limit: 8, window: "15 m" }, email),
    rateLimit({ bucket: "auth:signin:ip", limit: 30, window: "15 m" }, await clientIp()),
  ]);
  const limited = !perEmail.success ? perEmail : !perIp.success ? perIp : null;
  if (limited) {
    return { ok: false, error: { message: `Too many sign-in attempts. Try again in ${formatResetDelta(limited.reset)}.` } };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    console.error("[auth.signIn]", error.message);
    // Email-enumeration-safe copy: don't tell the attacker whether the
    // address exists. Exception: email-not-confirmed is a legit UX nudge.
    if (error.code === "email_not_confirmed" || /not confirmed/i.test(error.message)) {
      return { ok: false, error: { message: "Your email isn't confirmed yet — click the link we sent when you signed up." } };
    }
    return { ok: false, error: { message: `Email or password doesn't match. Try again, or use 'Forgot password'.${devDetail(error)}` } };
  }

  const safeNext = next && next.startsWith("/portal") && !next.includes("..") ? next : "/portal/dashboard";
  return { ok: true, data: { next: safeNext } };
}

// ── Forgot password (send reset email) ────────────────────────────────────────

export async function requestPasswordReset(formData: FormData): Promise<ActionResult<{ email: string }>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: { message: "Password reset is being configured — try again shortly." } };
  }
  const parsed = ForgotSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { ok: false, error: { message: parsed.error.issues[0]?.message ?? "Invalid email.", field: "email" } };
  }
  const { email } = parsed.data;

  const [perEmail, perIp] = await Promise.all([
    rateLimit({ bucket: "auth:reset:email", limit: 3, window: "1 h" }, email),
    rateLimit({ bucket: "auth:reset:ip", limit: 10, window: "1 h" }, await clientIp()),
  ]);
  const limited = !perEmail.success ? perEmail : !perIp.success ? perIp : null;
  if (limited) {
    return { ok: false, error: { message: `Too many reset requests. Try again in ${formatResetDelta(limited.reset)}.` } };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: await callbackUrl("/portal/reset-password"),
  });
  if (error) {
    console.error("[auth.requestPasswordReset]", error.message);
    // Deliberately don't leak whether the email exists — show success either way.
  }
  return { ok: true, data: { email } };
}

// ── Update password (after clicking reset link) ───────────────────────────────

export async function updatePassword(formData: FormData): Promise<ActionResult<null>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: { message: "Portal isn't configured yet." } };
  }
  const parsed = ResetSchema.safeParse({ password: formData.get("password") });
  if (!parsed.success) {
    return { ok: false, error: { message: parsed.error.issues[0]?.message ?? "Invalid password.", field: "password" } };
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { ok: false, error: { message: "Your reset link expired. Request a fresh one." } };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    console.error("[auth.updatePassword]", error.message);
    return { ok: false, error: { message: `Couldn't update your password. Request a fresh reset link and try again.${devDetail(error)}` } };
  }
  return { ok: true, data: null };
}

// ── Resend confirmation (for not-yet-verified accounts) ───────────────────────

export async function resendConfirmation(formData: FormData): Promise<ActionResult<{ email: string }>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: { message: "Portal isn't configured yet." } };
  }
  const parsed = ForgotSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { ok: false, error: { message: parsed.error.issues[0]?.message ?? "Invalid email.", field: "email" } };
  }
  const { email } = parsed.data;

  const [perEmail] = await Promise.all([
    rateLimit({ bucket: "auth:resend:email", limit: 3, window: "1 h" }, email),
  ]);
  if (!perEmail.success) {
    return { ok: false, error: { message: `Too many resends. Try again in ${formatResetDelta(perEmail.reset)}.` } };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: await callbackUrl() },
  });
  if (error) console.error("[auth.resendConfirmation]", error.message);
  // Same enumeration-safe pattern: always report success.
  return { ok: true, data: { email } };
}

// ── Sign out ──────────────────────────────────────────────────────────────────

export async function signOut(): Promise<never> {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch (error) {
    // A transient auth-endpoint failure shouldn't Oops instead of signing out —
    // the cookie is cleared on redirect regardless. (redirect() throws
    // NEXT_REDIRECT, so it stays OUTSIDE the try.)
    console.error("[auth.signOut]", error);
  }
  redirect("/portal");
}
