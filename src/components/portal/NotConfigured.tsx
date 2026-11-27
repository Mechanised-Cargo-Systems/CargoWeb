import Link from "next/link";

/**
 * Rendered in place of any portal screen when the Supabase env vars aren't
 * set yet. Keeps the surface friendly — tells the user what's missing,
 * links back to the public site, and avoids a raw 500.
 */
export function NotConfigured({ reason }: { reason?: string }) {
  return (
    <div className="mx-auto flex max-w-[640px] flex-col items-start gap-4 rounded-panel border border-line bg-surface p-[clamp(24px,4vw,40px)]">
      <span className="rounded-pill border border-line bg-wash px-3 py-1.5 text-[11px] leading-none font-bold tracking-[0.12em] text-redink">
        PORTAL · SETTING UP
      </span>
      <h1 className="text-[length:clamp(26px,4vw,38px)] leading-[1.05] font-black tracking-[-0.03em]">
        The portal isn&apos;t live yet.
      </h1>
      <p className="text-[15px] leading-[1.55] font-normal text-mute">
        {reason ??
          "This workspace is being configured. Sign-in opens as soon as our team finishes setup — usually within the hour. Try again shortly, or head back to the main site in the meantime."}
      </p>
      <Link
        href="/"
        className="mt-1 inline-flex cursor-pointer items-center gap-2 rounded-button border border-line bg-surface px-5 py-3 text-[13.5px] leading-none font-bold text-ink no-underline transition-transform hover:-translate-y-0.5"
      >
        ← Back to the main site
      </Link>
    </div>
  );
}
