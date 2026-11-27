"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { acceptTerms } from "@/app/portal/(app)/settings/actions";
import { Button } from "@/components/ui/Button";

/**
 * Dismissible Terms + Privacy acceptance strip shown above the dashboard
 * for users who haven't accepted yet. Soft — doesn't block navigation —
 * but the submit path for `createRequest` has its own gate so a user
 * can't send business work without accepting first.
 */
export function TermsAcceptance() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  function handleAccept() {
    startTransition(async () => {
      const r = await acceptTerms();
      if (r.ok) {
        setDismissed(true);
        router.refresh();
      }
    });
  }

  return (
    // Two-layer wrapper: outer matches the dashboard's own centering +
    // horizontal padding exactly, inner is the banner card. Previous version
    // used `sm:mx-10` on the single element, which overrode `mx-auto` and
    // left the banner stuck to the left edge on larger screens.
    <div className="mx-auto mt-4 w-full max-w-content px-6 sm:px-10">
      <div className="flex flex-wrap items-center gap-3 rounded-card border border-red/40 bg-wash px-4 py-3">
        <span
          aria-hidden="true"
          className="inline-flex size-7 items-center justify-center rounded-pill bg-red text-[13px] font-black text-white"
        >
          !
        </span>
        <div className="min-w-0 flex-1">
          <span className="block text-[13px] leading-tight font-extrabold text-ink">Quick housekeeping</span>
          <p className="mt-0.5 text-[12px] leading-[1.4] font-normal text-mute">
            Please review our{" "}
            <Link href="/terms" className="font-bold text-redink underline underline-offset-2">Terms of Service</Link>
            {" "}and{" "}
            <Link href="/privacy" className="font-bold text-redink underline underline-offset-2">Privacy Policy</Link>
            . You&apos;ll need to accept once before submitting your first request.
          </p>
        </div>
        <Button type="button" variant="primary" onClick={handleAccept} disabled={isPending}>
          {isPending ? "Saving…" : "I accept"}
        </Button>
      </div>
    </div>
  );
}
