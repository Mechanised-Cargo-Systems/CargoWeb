"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import {
  signUp,
  signIn,
  requestPasswordReset,
  resendConfirmation,
} from "@/app/portal/actions";
import { company } from "@/content/site";

type Mode = "signin" | "signup" | "forgot";

type Status =
  | { kind: "idle" }
  | { kind: "pending" }
  | { kind: "signup-sent"; email: string }
  | { kind: "reset-sent"; email: string }
  | { kind: "error"; message: string; field?: string };

const ERROR_MESSAGES: Record<string, string> = {
  link_invalid:
    "That confirmation link is no longer valid. Request a fresh one by trying to sign in.",
  link_missing:
    "Something was missing from that confirmation link. Request a fresh one by trying to sign in.",
  not_configured:
    "The portal is being set up — sign-in opens shortly. Try again in a few minutes.",
  otp_expired:
    "That confirmation link expired. Sign in to request a fresh one.",
  access_denied:
    "That link was rejected — it may have been clicked already, or it expired.",
  code_exchange_failed:
    "That confirmation link was processed in a different browser than the one you signed up with. Your account IS confirmed — just sign in below with the email and password you chose.",
  account_deleted:
    "Your account has been permanently deleted. You can create a new one anytime below.",
  signed_out_everywhere:
    "You've been signed out on every device. Sign in again below.",
};

const FIELD =
  "rounded-input border border-line bg-sunk px-4 py-3.5 text-[15px] leading-none font-medium text-ink placeholder:text-mute transition-[border-color,box-shadow] duration-200 ease-lift focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none disabled:opacity-60 aria-[invalid=true]:border-red";
const LABEL = "text-[11px] leading-none font-bold tracking-[0.08em] text-mute";

export function AuthForm({ next, initialError }: { next?: string; initialError?: string | null }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const initial: Status = initialError && ERROR_MESSAGES[initialError]
    ? { kind: "error", message: ERROR_MESSAGES[initialError] }
    : { kind: "idle" };
  const [status, setStatus] = useState<Status>(initial);
  const [isPending, startTransition] = useTransition();
  const busy = status.kind === "pending" || isPending;

  function switchMode(next: Mode) {
    setMode(next);
    setStatus({ kind: "idle" });
    if (next === "forgot") setPassword("");
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setStatus({ kind: "error", message: "Enter your email.", field: "email" });
      return;
    }

    const fd = new FormData();
    fd.set("email", trimmedEmail);
    if (next) fd.set("next", next);

    startTransition(async () => {
      setStatus({ kind: "pending" });
      try {
        if (mode === "signup") {
          if (password.length < 8) {
            setStatus({ kind: "error", message: "Password must be at least 8 characters.", field: "password" });
            return;
          }
          fd.set("password", password);
          const r = await signUp(fd);
          if (!r.ok) return setStatus({ kind: "error", message: r.error.message, field: r.error.field });
          if (r.data.needsConfirmation) return setStatus({ kind: "signup-sent", email: r.data.email });
          // Session already live (confirmation disabled) — go in.
          router.push(next && next.startsWith("/portal") ? next : "/portal/dashboard");
          router.refresh();
        } else if (mode === "signin") {
          if (!password) {
            setStatus({ kind: "error", message: "Enter your password.", field: "password" });
            return;
          }
          fd.set("password", password);
          const r = await signIn(fd);
          if (!r.ok) return setStatus({ kind: "error", message: r.error.message, field: r.error.field });
          router.push(r.data.next);
          router.refresh();
        } else {
          const r = await requestPasswordReset(fd);
          if (!r.ok) return setStatus({ kind: "error", message: r.error.message, field: r.error.field });
          setStatus({ kind: "reset-sent", email: r.data.email });
        }
      } catch (error) {
        console.error("[AuthForm] unexpected:", error);
        setStatus({ kind: "error", message: "Something went wrong reaching our server. Try again." });
      }
    });
  }

  async function handleResendConfirmation(emailToResend: string) {
    const fd = new FormData();
    fd.set("email", emailToResend);
    startTransition(async () => {
      await resendConfirmation(fd);
      // We don't change status — the "Check your inbox" screen already covers it.
    });
  }

  // ── "Check your inbox" screens ──────────────────────────────────────────────
  if (status.kind === "signup-sent") {
    return (
      <InboxNotice
        title="Confirm your email"
        body={
          <>
            We sent a confirmation link to <b className="text-ink">{status.email}</b>. Click it to activate your
            account — the link stays valid for a few minutes. After that you sign in with just your email and
            password.
          </>
        }
        secondary={
          <>
            <button
              type="button"
              onClick={() => handleResendConfirmation(status.email)}
              className="cursor-pointer text-[13.5px] leading-none font-bold text-redink underline underline-offset-[3px]"
              disabled={busy}
            >
              Resend the link →
            </button>
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className="cursor-pointer text-[13.5px] leading-none font-normal text-mute underline-offset-[3px] hover:text-redink hover:underline"
            >
              Back to sign in
            </button>
          </>
        }
      />
    );
  }

  if (status.kind === "reset-sent") {
    return (
      <InboxNotice
        title="Check your inbox"
        body={
          <>
            If an account exists for <b className="text-ink">{status.email}</b>, we&apos;ve sent a password-reset
            link. Click it to pick a new password. (Didn&apos;t get it? Check spam, or try signing in.)
          </>
        }
        secondary={
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className="cursor-pointer text-[13.5px] leading-none font-bold text-redink underline underline-offset-[3px]"
          >
            Back to sign in
          </button>
        }
      />
    );
  }

  // ── Main form ──────────────────────────────────────────────────────────────
  const titleCopy =
    mode === "signin" ? "Sign in" :
    mode === "signup" ? "Create your account" :
    "Reset your password";

  const submitCopy =
    mode === "signin" ? "Sign in →" :
    mode === "signup" ? "Create account →" :
    "Send reset link →";

  return (
    <form className="flex flex-col gap-3" onSubmit={handleSubmit} noValidate>
      {/* Mode toggle, only when not in forgot flow */}
      {mode !== "forgot" && (
        <div className="mb-1 inline-flex self-start rounded-pill border border-line bg-sunk p-1" role="tablist">
          {(["signin", "signup"] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              role="tab"
              aria-selected={mode === m}
              className={cn(
                "cursor-pointer rounded-pill px-3.5 py-1.5 text-[12px] leading-none font-extrabold transition-colors",
                mode === m ? "bg-red text-white" : "text-mute hover:text-ink",
              )}
            >
              {m === "signin" ? "Sign in" : "Sign up"}
            </button>
          ))}
        </div>
      )}

      <span className="text-[16px] leading-tight font-extrabold text-ink">{titleCopy}</span>

      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>EMAIL</span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={busy}
          aria-invalid={status.kind === "error" && status.field === "email"}
          className={FIELD}
        />
      </label>

      {mode !== "forgot" && (
        <label className="flex flex-col gap-1.5">
          <span className="flex items-baseline justify-between">
            <span className={LABEL}>PASSWORD</span>
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="cursor-pointer text-[11px] font-bold text-mute hover:text-redink"
              tabIndex={-1}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </span>
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={mode === "signup" ? 8 : 1}
            maxLength={128}
            disabled={busy}
            aria-invalid={status.kind === "error" && status.field === "password"}
            className={FIELD}
          />
        </label>
      )}

      {status.kind === "error" && (
        <p role="alert" className="rounded-[14px] bg-wash px-4 py-[11px] text-[13px] leading-[1.4] font-semibold text-redink">
          {status.message}
        </p>
      )}

      <Button type="submit" variant="primary" disabled={busy} className="self-start">
        {busy ? "Working…" : submitCopy}
      </Button>

      <div className="mt-1 flex flex-wrap items-center justify-between gap-3 text-[12.5px] leading-tight font-medium">
        {mode === "signin" && (
          <>
            <button
              type="button"
              onClick={() => switchMode("forgot")}
              className="cursor-pointer font-bold text-redink underline underline-offset-[3px]"
            >
              Forgot password?
            </button>
            <button
              type="button"
              onClick={() => switchMode("signup")}
              className="cursor-pointer text-mute hover:text-redink"
            >
              Need an account? <b className="text-ink">Sign up →</b>
            </button>
          </>
        )}
        {mode === "signup" && (
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className="cursor-pointer text-mute hover:text-redink"
          >
            Already have an account? <b className="text-ink">Sign in →</b>
          </button>
        )}
        {mode === "forgot" && (
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className="cursor-pointer text-mute hover:text-redink"
          >
            ← Back to sign in
          </button>
        )}
      </div>

      <p className="mt-2 text-[12px] leading-[1.45] font-normal text-mute">
        {mode === "signup"
          ? "We'll email you a one-time link to confirm the account — that's it, no further verification steps."
          : mode === "forgot"
          ? `Enter the email on your ${company.shortName} account and we'll send a reset link.`
          : "First time here? Use 'Sign up' above — you'll pick a password now, and confirm your email once."}
      </p>
    </form>
  );
}

function InboxNotice({ title, body, secondary }: { title: string; body: React.ReactNode; secondary: React.ReactNode }) {
  return (
    <div className="flex animate-[mcsIn_0.3s_backwards] flex-col items-start gap-3 rounded-panel border border-line bg-surface p-7">
      <span className="inline-flex size-10 items-center justify-center rounded-pill bg-wash text-redink" aria-hidden="true">
        ✓
      </span>
      <h2 className="text-[length:clamp(22px,3vw,28px)] leading-[1.1] font-black tracking-[-0.02em]">{title}</h2>
      <p className="text-[15px] leading-[1.5] font-normal text-mute">{body}</p>
      <div className="mt-2 flex flex-wrap items-center gap-4">{secondary}</div>
    </div>
  );
}
