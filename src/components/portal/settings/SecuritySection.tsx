"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { signOutEverywhere } from "@/app/portal/(app)/settings/actions";

/** Tier 2 #24 — revoke every session, including this one. Success redirects
 *  server-side (the action never returns), so there's no result to branch on. */
export function SecuritySection() {
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <p className="max-w-[460px] text-[13px] leading-[1.5] font-normal text-mute">
        Signs every device out, including this one — use it if you think your account was accessed somewhere you
        didn&apos;t expect. You&apos;ll need to sign back in here afterwards.
      </p>
      <Button
        type="button"
        variant="secondary"
        disabled={isPending}
        onClick={() => startTransition(() => signOutEverywhere())}
        className="shrink-0 self-start"
      >
        {isPending ? "Signing out…" : "Sign out everywhere"}
      </Button>
    </div>
  );
}
