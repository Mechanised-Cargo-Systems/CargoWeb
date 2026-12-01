"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import { Button } from "@/components/ui/Button";

/**
 * Route-level error boundary. Without this file an uncaught render/data error
 * shows Next.js's unstyled default — the user is left with no idea what
 * happened. This keeps them inside the site with a way back.
 *
 * The digest shown to the user is Next's hash of a server-side throw; reporting
 * the error to Sentry here attaches that digest so the "Error reference" the
 * user quotes maps straight to the captured issue (with its real, unhashed
 * stack from the server runtime).
 */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error, { tags: { boundary: "route-error" }, extra: { digest: error.digest } });
  }, [error]);

  return (
    <div className="mx-auto grid max-w-content grid-cols-1 gap-4 px-6 pt-[150px] pb-20 sm:grid-cols-2 sm:px-10 sm:pt-[150px] sm:pb-20">
      <div className="flex min-h-[260px] -rotate-1 items-end overflow-hidden rounded-panel bg-red px-10 py-8 text-white sm:min-h-[420px]">
        <span className="text-[length:clamp(90px,18vw,200px)] leading-[0.8] font-black tracking-[-0.06em]">Oops</span>
      </div>
      <div className="flex flex-col justify-end gap-3.5 rounded-panel border border-line bg-surface p-10">
        <h1 className="text-[length:clamp(32px,5vw,52px)] leading-none font-black tracking-[-0.04em]">Something went wrong</h1>
        <p className="text-[17px] leading-normal font-normal text-mute">
          An unexpected error stopped this page from loading. Your data is safe — try again, or head back home.
        </p>
        {error.digest && <p className="text-xs font-semibold text-mute">Error reference: {error.digest}</p>}
        <div className="mt-1.5 flex flex-wrap gap-3">
          <Button variant="primary" onClick={reset}>
            Try again
          </Button>
          <Button href="/" variant="secondary" withArrow>
            Back to home
          </Button>
        </div>
      </div>
    </div>
  );
}
