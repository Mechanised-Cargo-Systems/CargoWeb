import type { Metadata } from "next";
import Link from "next/link";
import { getPosts } from "@/lib/utils";
import { formatLongDate } from "@/lib/formatDate";
import { buildMetadata } from "@/lib/seo";
import { listPublishedAdvisories } from "@/lib/data/advisories";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = {
  ...buildMetadata({ title: "Advisories", description: "Customs, port, and freight advisories from the MCS ops team.", path: "/portal/advisories" }),
  robots: { index: false, follow: false },
};

interface AdvisoryMetadata {
  title: string;
  publishedAt: string;
  summary: string;
  tag?: string;
  category?: string;
}

interface FeedItem {
  slug: string;
  title: string;
  summary: string;
  tag?: string;
  publishedAt: string;
}

/**
 * Advisory feed — ops-team updates on anything that affects a shipper in
 * Tanzania (customs calendar changes, port/border status, regulatory
 * updates). Two sources merge into one list:
 *   - DB-backed posts authored through the portal admin UI (new path).
 *   - MDX files under `src/content/advisories/` (legacy history — kept so
 *     already-committed posts don't disappear).
 * DB posts win on slug collision so an admin can re-publish a legacy MDX
 * post with the same slug and have their edit stick.
 */
export default async function AdvisoriesPage() {
  const mdxPosts = getPosts(["src", "content", "advisories"]) as Array<{
    slug: string;
    metadata: AdvisoryMetadata;
    content: string;
  }>;
  const dbRows = isSupabaseConfigured() ? await listPublishedAdvisories() : [];

  const seen = new Set<string>();
  const combined: FeedItem[] = [];
  for (const row of dbRows) {
    if (!row.published_at) continue;
    seen.add(row.slug);
    combined.push({
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      tag: row.tag ?? undefined,
      publishedAt: row.published_at,
    });
  }
  for (const post of mdxPosts) {
    if (seen.has(post.slug)) continue;
    combined.push({
      slug: post.slug,
      title: post.metadata.title,
      summary: post.metadata.summary,
      tag: post.metadata.tag,
      publishedAt: post.metadata.publishedAt,
    });
  }

  const sorted = combined.sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  );

  return (
    <div className="mx-auto flex max-w-content flex-col gap-6 px-6 pt-10 sm:px-10 sm:pt-14">
      <header className="flex flex-col gap-1.5">
        <span className="self-start rounded-pill border border-line bg-wash px-3 py-1.5 text-[10.5px] leading-none font-bold tracking-[0.14em] text-redink">
          ADVISORIES
        </span>
        <h1 className="text-[length:clamp(30px,5vw,48px)] leading-[0.98] font-black tracking-[-0.03em]">
          What&apos;s changed on the ground.
        </h1>
        <p className="max-w-[620px] text-[14px] leading-[1.55] font-normal text-mute">
          Customs rule changes, port notices, border status, corridor advisories — written by the MCS ops team
          and posted when it actually matters.
        </p>
      </header>

      {sorted.length === 0 ? (
        <div className="flex flex-col gap-2 rounded-card border border-dashed border-line bg-sunk/40 p-6">
          <span className="text-[11px] leading-none font-bold tracking-[0.14em] text-mute">ALL QUIET ON THE CORRIDOR</span>
          <p className="text-[13.5px] leading-[1.55] font-normal text-mute">
            No advisories to report. When something material changes — a border closure, a tariff update, a port
            notice, an unusual delay on the corridor — we post it here first. Quiet days mean quiet days.
          </p>
        </div>
      ) : (
        <>
          <StalenessBanner lastPublishedAt={sorted[0].publishedAt} />
          <ul className="flex flex-col gap-3">
          {sorted.map((post) => (
            <li key={post.slug}>
              <Link
                href={`/portal/advisories/${post.slug}`}
                className="group flex flex-col gap-2 rounded-card border border-line bg-surface p-5 no-underline transition-all duration-200 hover:-translate-y-0.5 hover:border-red hover:shadow-[0_18px_40px_-28px_rgba(0,0,0,0.3)]"
              >
                <div className="flex flex-wrap items-center gap-2 text-[10.5px] leading-none font-bold tracking-[0.12em]">
                  {post.tag && (
                    <span className="rounded-pill bg-wash px-2.5 py-1 text-redink">{post.tag}</span>
                  )}
                  <span className="text-mute">{formatLongDate(post.publishedAt)}</span>
                </div>
                <h2 className="text-[length:clamp(18px,2.5vw,22px)] leading-tight font-extrabold text-ink group-hover:text-redink">
                  {post.title}
                </h2>
                <p className="text-[13.5px] leading-[1.5] font-normal text-mute">{post.summary}</p>
                <span className="mt-1 text-[12.5px] leading-none font-bold text-redink">Read in full →</span>
              </Link>
            </li>
          ))}
          </ul>
        </>
      )}
    </div>
  );
}

/**
 * Honest staleness banner. Advisories go quiet for weeks at a time in normal
 * operation — the old empty-state copy "assumes active posting" so a user
 * hitting the page a month later thought the feed was broken. Surface
 * time-since-last-post so quiet IS the state, not a bug.
 */
function StalenessBanner({ lastPublishedAt }: { lastPublishedAt: string }) {
  // Server-side render time is intentional — the page lives under /portal/(app)
  // which is already dynamic (reads cookies), so this re-computes per request.
  // eslint-disable-next-line react-hooks/purity
  const daysOld = Math.floor((Date.now() - new Date(lastPublishedAt).getTime()) / 86_400_000);
  if (daysOld < 14) return null;
  const phrase =
    daysOld >= 90 ? "all quiet on the corridor"
    : daysOld >= 30 ? "no material changes this month"
    : "no material changes in a fortnight";
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-[14px] border border-dashed border-line bg-sunk/40 px-4 py-2.5">
      <span className="text-[11.5px] leading-tight font-medium text-mute">
        Last advisory posted {daysOld} day{daysOld === 1 ? "" : "s"} ago — {phrase}.
      </span>
      <span className="text-[10.5px] leading-none font-bold tracking-[0.12em] text-mute">QUIET IS THE SIGNAL</span>
    </div>
  );
}
