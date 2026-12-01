import { NextResponse, type NextRequest } from "next/server";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

/**
 * Auth callback. Three flows land here:
 *   - **Signup confirmation** (type=signup): user clicked the link in the
 *     "Confirm your email" email → session gets set → redirect to `next` or
 *     the dashboard.
 *   - **Password recovery** (type=recovery): user clicked the link in the
 *     "Reset your password" email → short-lived session → redirect to
 *     /portal/reset-password where they pick a new password.
 *   - **Magic link** (type=magiclink): legacy path, still honoured so
 *     existing issued links don't break during the migration.
 *
 * Failures land back at `/portal` with a `?error=` code the AuthForm
 * translates to copy — no stack traces in the URL, no silent redirects.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;

  if (!isSupabaseConfigured()) {
    const fail = url.clone();
    fail.pathname = "/portal";
    fail.search = "?error=not_configured";
    return NextResponse.redirect(fail);
  }
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type"); // "magiclink" | "signup" | "recovery" | ...
  const nextParam = url.searchParams.get("next");

  // Supabase appends ?error=...&error_code=... when a link is expired, already
  // used, or rejected by the redirect allow-list. Handle these FIRST so the
  // user sees accurate copy instead of the generic "link_missing" they'd get
  // from falling through to the no-code/no-token branch below.
  const providerError = url.searchParams.get("error_code") ?? url.searchParams.get("error");
  if (providerError) {
    console.error("[portal.callback] provider error:", providerError, url.searchParams.get("error_description"));
    const mapped = /expired|otp_expired/i.test(providerError)
      ? "otp_expired"
      : /access_denied/i.test(providerError)
        ? "access_denied"
        : "link_invalid";
    const fail = url.clone();
    fail.pathname = "/portal";
    fail.search = `?error=${encodeURIComponent(mapped)}`;
    return NextResponse.redirect(fail);
  }

  // Only allow redirecting back to a /portal path — never an open redirect.
  // Recovery flows override whatever `next` was passed and always land on
  // the reset-password page; the session they establish is intentionally
  // short-lived and only meant for setting a new password.
  const isRecovery = type === "recovery";
  const next = isRecovery
    ? "/portal/reset-password"
    : nextParam && nextParam.startsWith("/portal") && !nextParam.includes("..")
      ? nextParam
      : "/portal/dashboard";

  const bounce = (errorCode: string) => {
    const fail = url.clone();
    fail.pathname = "/portal";
    fail.search = `?error=${encodeURIComponent(errorCode)}`;
    return NextResponse.redirect(fail);
  };

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("[portal.callback] exchangeCodeForSession failed:", error.message);
      // Two common cases both land here with the same symptom:
      //   1. A real expired / tampered link → user needs a fresh one.
      //   2. A PKCE mismatch: user clicked the confirmation link in a
      //      different browser / tab than the one that signed up (the
      //      code_verifier cookie is per-browser). The account *is*
      //      confirmed server-side even though the exchange failed —
      //      signing in with the password works.
      // Either way we send them to the sign-in page with a code that
      // explains both outcomes without blaming the user.
      return bounce(/expired/i.test(error.message) ? "otp_expired" : "code_exchange_failed");
    }
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type: type as "magiclink" | "signup" | "email" | "recovery" | "invite" | "email_change",
      token_hash: tokenHash,
    });
    if (error) {
      console.error("[portal.callback] verifyOtp failed:", error.message);
      return bounce("link_invalid");
    }
  } else {
    return bounce("link_missing");
  }

  const success = url.clone();
  success.pathname = next;
  success.search = "";
  return NextResponse.redirect(success);
}
