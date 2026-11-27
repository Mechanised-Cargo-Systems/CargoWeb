"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { changeEmail } from "@/app/portal/(app)/settings/actions";

/**
 * Account email change flow. Supabase emails a confirmation link to the NEW
 * address; the switch finalises when the user clicks it. We show a soft
 * "check your new inbox" acknowledgement — the UI can't actually confirm
 * delivery, but we never report success unless Supabase accepts the request.
 */
export function EmailChangeForm({ currentEmail }: { currentEmail: string }) {
  const { addToast } = useToast();
  const [newEmail, setNewEmail] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const trimmed = newEmail.trim().toLowerCase();
    if (!trimmed) {
      setError("Enter the new email address.");
      return;
    }
    if (trimmed === currentEmail.toLowerCase()) {
      setError("That's already your account email.");
      return;
    }
    const fd = new FormData();
    fd.set("newEmail", trimmed);
    startTransition(async () => {
      const r = await changeEmail(fd);
      if (!r.ok) {
        setError(r.error.message);
        return;
      }
      setSent(r.data.newEmail);
      setNewEmail("");
      addToast({ variant: "success", message: "Confirmation sent to the new email." });
    });
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-2 rounded-[12px] border border-line bg-wash px-4 py-3">
        <span className="text-[12.5px] font-extrabold text-redink">Check your new inbox</span>
        <p className="text-[12px] leading-[1.45] font-normal text-mute">
          We sent a confirmation link to <b className="text-ink">{sent}</b>. Click it within 10 minutes to finish
          the switch. Until you do, your sign-in email stays as <b className="text-ink">{currentEmail}</b>.
        </p>
        <button
          type="button"
          onClick={() => setSent(null)}
          className="mt-1 cursor-pointer self-start text-[12px] font-bold text-redink underline underline-offset-[3px]"
        >
          Change to a different email →
        </button>
      </div>
    );
  }

  const FIELD =
    "rounded-input border border-line bg-sunk px-4 py-3 text-[14.5px] leading-none font-medium text-ink placeholder:text-mute focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none disabled:opacity-60";
  const LABEL = "text-[11px] leading-none font-bold tracking-[0.08em] text-mute";

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>NEW EMAIL ADDRESS</span>
        <input
          type="email"
          autoComplete="email"
          className={FIELD}
          placeholder="you@newcompany.com"
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
          required
          disabled={isPending}
        />
      </label>
      {error && (
        <p role="alert" className="rounded-[12px] bg-wash px-3 py-2 text-[12.5px] font-semibold text-redink">
          {error}
        </p>
      )}
      <Button type="submit" variant="secondary" disabled={isPending || !newEmail.trim()} className="self-start">
        {isPending ? "Sending…" : "Send confirmation to new email"}
      </Button>
      <p className="text-[11.5px] leading-[1.4] font-normal text-mute">
        We send a confirmation link to the new address. Your account email only changes when you click that link
        — you won&apos;t be signed out in the meantime.
      </p>
    </form>
  );
}
