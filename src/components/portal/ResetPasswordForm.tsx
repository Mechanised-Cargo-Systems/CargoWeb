"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { updatePassword } from "@/app/portal/actions";

/**
 * Lands on the reset-password page once the user has clicked their recovery
 * link — Supabase has already established a short-lived session at that
 * point, so `updatePassword` can run against the authenticated user.
 *
 * Confirming the password twice catches the single most common pw-reset
 * mistake without being cumbersome.
 */
export function ResetPasswordForm() {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  const FIELD =
    "rounded-input border border-line bg-sunk px-4 py-3.5 text-[15px] leading-none font-medium text-ink placeholder:text-mute focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none disabled:opacity-60";
  const LABEL = "text-[11px] leading-none font-bold tracking-[0.08em] text-mute";

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (pw.length < 8) return setError("Password must be at least 8 characters.");
    if (pw !== pw2) return setError("Passwords don't match.");
    const fd = new FormData();
    fd.set("password", pw);
    startTransition(async () => {
      const r = await updatePassword(fd);
      if (!r.ok) return setError(r.error.message);
      setSuccess(true);
      // Short pause so the user sees the success state before the redirect.
      setTimeout(() => {
        router.push("/portal/dashboard");
        router.refresh();
      }, 1200);
    });
  }

  if (success) {
    return (
      <div className="flex animate-[mcsIn_0.3s_backwards] flex-col items-start gap-3 rounded-panel border border-line bg-surface p-7">
        <span className="inline-flex size-10 items-center justify-center rounded-pill bg-wash text-redink" aria-hidden="true">
          ✓
        </span>
        <h2 className="text-[22px] leading-tight font-black tracking-[-0.02em]">Password updated</h2>
        <p className="text-[14.5px] leading-[1.5] font-normal text-mute">
          Taking you to the dashboard…
        </p>
      </div>
    );
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={handleSubmit} noValidate>
      <span className="text-[16px] leading-tight font-extrabold text-ink">Pick a new password</span>
      <label className="flex flex-col gap-1.5">
        <span className="flex items-baseline justify-between">
          <span className={LABEL}>NEW PASSWORD</span>
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="cursor-pointer text-[11px] font-bold text-mute hover:text-redink"
            tabIndex={-1}
          >
            {show ? "Hide" : "Show"}
          </button>
        </span>
        <input
          type={show ? "text" : "password"}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          required
          minLength={8}
          maxLength={128}
          disabled={isPending}
          className={FIELD}
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>CONFIRM PASSWORD</span>
        <input
          type={show ? "text" : "password"}
          autoComplete="new-password"
          placeholder="Type it again"
          value={pw2}
          onChange={(e) => setPw2(e.target.value)}
          required
          minLength={8}
          maxLength={128}
          disabled={isPending}
          className={FIELD}
        />
      </label>
      {error && (
        <p role="alert" className="rounded-[14px] bg-wash px-4 py-[11px] text-[13px] leading-[1.4] font-semibold text-redink">
          {error}
        </p>
      )}
      <Button type="submit" variant="primary" disabled={isPending} className="self-start">
        {isPending ? "Updating…" : "Update password →"}
      </Button>
    </form>
  );
}
