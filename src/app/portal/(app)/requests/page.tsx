import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { RequestsList } from "@/components/portal/requests/RequestsList";
import { listRequests, countsByBucket, BUCKET_LABELS, type RequestBucket } from "@/lib/data/requests";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { NotConfigured } from "@/components/portal/NotConfigured";
import { buildMetadata } from "@/lib/seo";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  ...buildMetadata({
    title: "Requests",
    description: "Your cargo requests and new submissions.",
    path: "/portal/requests",
  }),
  robots: { index: false, follow: false },
};

const BUCKETS: RequestBucket[] = ["active", "draft", "completed", "archived", "all"];

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ bucket?: string }>;
}) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto px-6 pt-10 pb-20 sm:px-10 sm:pt-16">
        <NotConfigured />
      </div>
    );
  }

  const sp = await searchParams;
  const bucket: RequestBucket = (BUCKETS.includes(sp.bucket as RequestBucket) ? sp.bucket : "active") as RequestBucket;
  const [requests, counts] = await Promise.all([listRequests(bucket), countsByBucket()]);

  return (
    <div className="mx-auto flex max-w-content flex-col gap-6 px-6 pt-10 sm:px-10 sm:pt-14">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="self-start rounded-pill border border-line bg-wash px-3 py-1.5 text-[10.5px] leading-none font-bold tracking-[0.14em] text-redink">
              REQUESTS
            </span>
            <h1 className="text-[length:clamp(30px,5vw,48px)] leading-[0.98] font-black tracking-[-0.03em]">
              Your cargo requests.
            </h1>
          </div>
          <Button href="/portal/requests/new" variant="primary" withArrow>
            New request
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter requests">
          {BUCKETS.map((b) => {
            const active = b === bucket;
            const count = counts[b];
            return (
              <Link
                key={b}
                href={`/portal/requests?bucket=${b}`}
                role="tab"
                aria-selected={active}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2 rounded-pill border px-3 py-1.5 text-[12px] leading-none font-extrabold no-underline transition-colors",
                  active
                    ? "border-red bg-red text-white"
                    : "border-line bg-surface text-ink hover:border-red hover:text-redink",
                )}
              >
                {BUCKET_LABELS[b]}
                <span className={cn("rounded-pill px-1.5 py-0.5 font-mono text-[10px]", active ? "bg-white/20" : "bg-sunk text-mute")}>
                  {count}
                </span>
              </Link>
            );
          })}
        </div>
      </header>

      <RequestsList requests={requests} />
    </div>
  );
}
