import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { currentUserIsAdmin } from "@/lib/data/admin";
import { getRecentLimitHits } from "@/lib/ratelimit";
import { NotConfigured } from "@/components/portal/NotConfigured";
import { buildMetadata } from "@/lib/seo";

/**
 * Tier 2 #23 — per-identifier rate-limit visibility. The Upstash dashboard
 * only shows aggregate totals; this answers the specific debugging question
 * "was this email/IP/user-id actually rate-limited, and on what?" without
 * needing Upstash console access.
 */
export const metadata: Metadata = {
  ...buildMetadata({ title: "Rate limits", description: "MCS ops rate-limit lookup.", path: "/portal/admin/ratelimits" }),
  robots: { index: false, follow: false },
};

export default async function RateLimitsPage({
  searchParams,
}: {
  searchParams: Promise<{ identifier?: string }>;
}) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto px-6 pt-10 pb-20 sm:px-10 sm:pt-16">
        <NotConfigured />
      </div>
    );
  }

  if (!(await currentUserIsAdmin())) notFound();

  const sp = await searchParams;
  const identifier = sp.identifier?.trim() ?? "";
  const hits = identifier ? await getRecentLimitHits(identifier) : null;

  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-6 px-6 pt-10 pb-20 sm:px-10 sm:pt-14">
      <header className="flex flex-col gap-1.5">
        <span className="self-start rounded-pill border border-red bg-red px-3 py-1.5 text-[10.5px] leading-none font-bold tracking-[0.14em] text-white">
          ADMIN · RATE LIMITS
        </span>
        <h1 className="text-[length:clamp(26px,4vw,38px)] leading-[0.98] font-black tracking-[-0.03em]">
          Was this limited?
        </h1>
        <p className="text-[13.5px] leading-[1.5] font-normal text-mute">
          Checks every known rate-limit bucket for an exact identifier match over the last 24 hours. Email-keyed
          buckets (sign-in, sign-up, password reset, email change) need an email; user-keyed buckets (uploads,
          messages) need the account&apos;s UUID — Upstash&apos;s own dashboard shows aggregate totals only, this is
          the per-identifier drill-down.
        </p>
        <Link href="/portal/admin" className="mt-1 self-start text-[12.5px] font-bold text-mute no-underline hover:text-redink">
          ← Back to inbox
        </Link>
      </header>

      <form method="GET" className="flex items-center gap-2">
        <input
          type="text"
          name="identifier"
          defaultValue={identifier}
          placeholder="email, user UUID, or IP"
          className="flex-1 rounded-input border border-line bg-sunk px-4 py-3 text-[14px] font-medium text-ink placeholder:text-mute focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none"
        />
        <button
          type="submit"
          className="cursor-pointer rounded-input border border-red bg-red px-5 py-3 text-[13px] font-extrabold text-white"
        >
          Check
        </button>
      </form>

      {hits !== null && (
        <section className="flex flex-col gap-2 rounded-card border border-line bg-surface p-5">
          {hits.length === 0 ? (
            <p className="text-[13px] font-medium text-mute">
              No rate-limit hits recorded for <span className="font-mono text-ink">{identifier}</span> in the last 24h.
            </p>
          ) : (
            <>
              <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-redink">
                {hits.length} HIT{hits.length === 1 ? "" : "S"} FOR <span className="font-mono">{identifier}</span>
              </span>
              <ul className="flex flex-col gap-1.5">
                {hits.map((hit) => (
                  <li key={hit.bucket} className="flex items-center justify-between gap-3 rounded-[10px] bg-sunk px-3 py-2">
                    <span className="font-mono text-[12.5px] font-bold text-ink">{hit.bucket}</span>
                    <span className="text-[11.5px] font-medium text-mute">
                      {new Date(hit.limitedAtMs).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
    </div>
  );
}
