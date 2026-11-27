import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CustomMDX } from "@/components/mdx";
import { getPosts } from "@/lib/utils";
import { formatLongDate } from "@/lib/formatDate";
import { buildMetadata } from "@/lib/seo";
import { getAdvisoryBySlug } from "@/lib/data/advisories";
import { isSupabaseConfigured } from "@/lib/supabase/server";

interface AdvisoryMetadata {
  title: string;
  publishedAt: string;
  summary: string;
  tag?: string;
}

interface Resolved {
  title: string;
  summary: string;
  tag?: string;
  publishedAt: string;
  // One of the two is set — mdxContent for legacy posts, bodyHtml for DB posts.
  mdxContent?: string;
  bodyHtml?: string;
}

/**
 * Resolve an advisory by slug from DB first (new in-portal editor) then from
 * MDX (legacy history). DB rows are RLS-scoped: members see published only,
 * admins see drafts too, non-members get nothing.
 */
async function resolve(slug: string): Promise<Resolved | null> {
  if (isSupabaseConfigured()) {
    const row = await getAdvisoryBySlug(slug);
    if (row) {
      return {
        title: row.title,
        summary: row.summary,
        tag: row.tag ?? undefined,
        publishedAt: row.published_at ?? row.created_at,
        bodyHtml: row.body_html,
      };
    }
  }
  const post = (getPosts(["src", "content", "advisories"]) as Array<{
    slug: string;
    metadata: AdvisoryMetadata;
    content: string;
  }>).find((p) => p.slug === slug);
  if (!post) return null;
  return {
    title: post.metadata.title,
    summary: post.metadata.summary,
    tag: post.metadata.tag,
    publishedAt: post.metadata.publishedAt,
    mdxContent: post.content,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolve(slug);
  if (!resolved) return {};
  return {
    ...buildMetadata({
      title: resolved.title,
      description: resolved.summary,
      path: `/portal/advisories/${slug}`,
    }),
    robots: { index: false, follow: false },
  };
}

export default async function AdvisoryDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const resolved = await resolve(slug);
  if (!resolved) notFound();

  return (
    <article className="mx-auto flex max-w-[760px] flex-col gap-5 px-6 pt-10 sm:px-10 sm:pt-14">
      <nav aria-label="Breadcrumb" className="text-[12.5px] leading-none font-medium text-mute">
        <Link href="/portal/advisories" className="text-mute no-underline hover:text-redink">
          Advisories
        </Link>{" "}
        / <b className="text-ink">{resolved.title}</b>
      </nav>

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 text-[10.5px] leading-none font-bold tracking-[0.12em]">
          {resolved.tag && (
            <span className="rounded-pill bg-wash px-2.5 py-1 text-redink">{resolved.tag}</span>
          )}
          <span className="text-mute">{formatLongDate(resolved.publishedAt)}</span>
        </div>
        <h1 className="text-[length:clamp(26px,4vw,40px)] leading-[1.1] font-black tracking-[-0.025em]">
          {resolved.title}
        </h1>
        <p className="text-[length:clamp(14.5px,1.6vw,16px)] leading-[1.5] font-normal text-mute">
          {resolved.summary}
        </p>
      </header>

      <div className="prose max-w-none rounded-panel border border-line bg-surface p-[clamp(20px,3vw,32px)] text-[14.5px] leading-[1.65] text-ink [&_a]:font-bold [&_a]:text-redink [&_a]:underline [&_a]:underline-offset-2 [&_h2]:mt-5 [&_h2]:mb-2 [&_h2]:text-[18px] [&_h2]:font-extrabold [&_h3]:mt-4 [&_h3]:mb-1.5 [&_h3]:text-[16px] [&_h3]:font-extrabold [&_p]:my-2 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_strong]:font-bold [&_blockquote]:border-l-2 [&_blockquote]:border-line [&_blockquote]:pl-3 [&_blockquote]:text-mute">
        {resolved.bodyHtml
          ? /* Server-sanitized by the create/update actions in /admin/advisories/actions.ts
             * — the DB column is the trust boundary, this render is direct. */
            <div dangerouslySetInnerHTML={{ __html: resolved.bodyHtml }} />
          : <CustomMDX source={resolved.mdxContent!} />}
      </div>
    </article>
  );
}
