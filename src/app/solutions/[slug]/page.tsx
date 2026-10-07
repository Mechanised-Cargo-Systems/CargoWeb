import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { CustomMDX } from "@/components/mdx";
import { Logo } from "@/components/layout/Logo";
import { Button } from "@/components/ui/Button";
import { getPosts } from "@/lib/utils";
import { formatLongDate } from "@/lib/formatDate";
import { company, baseURL } from "@/content/site";
import { buildMetadata, breadcrumbJsonLd } from "@/lib/seo";

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const posts = getPosts(["src", "content", "services"]);
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPosts(["src", "content", "services"]).find((p) => p.slug === slug);
  if (!post) return {};

  return buildMetadata({
    title: post.metadata.title,
    description: post.metadata.summary,
    // Slugs come from filenames and can contain characters (e.g. "&") that
    // need percent-encoding wherever they're embedded in a raw URL string.
    path: `/solutions/${encodeURIComponent(post.slug)}`,
    type: "article",
    keywords: [post.metadata.title, post.metadata.tag, "clearing and forwarding Tanzania"].filter(
      (v): v is string => Boolean(v),
    ),
    ogImage: { title: post.metadata.title, tag: post.metadata.tag || "SOLUTIONS" },
  });
}

export default async function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const services = getPosts(["src", "content", "services"]);
  const post = services.find((p) => p.slug === slug);

  if (!post) {
    notFound();
  }

  const otherServices = services.filter((s) => s.slug !== slug);
  const encodedSlug = encodeURIComponent(post.slug);

  const serviceJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: post.metadata.title,
    description: post.metadata.summary,
    provider: { "@id": `${baseURL}/#organization` },
    areaServed: "Tanzania",
    url: `${baseURL}/solutions/${encodedSlug}`,
  };

  const breadcrumb = breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Solutions", path: "/solutions" },
    { name: post.metadata.title, path: `/solutions/${encodedSlug}` },
  ]);

  return (
    <div className="mx-auto flex max-w-content flex-col gap-5 px-6 pt-[120px] pb-20 sm:px-[clamp(24px,5vw,56px)] sm:pt-[120px] sm:pb-[90px]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />

      <nav aria-label="Breadcrumb" className="text-[13px] leading-none font-medium text-mute">
        <Link href="/solutions" className="text-mute no-underline hover:text-redink">
          Solutions
        </Link>{" "}
        / <b className="text-ink">{post.metadata.title}</b>
      </nav>
      <h1 className="max-w-[900px] text-[length:clamp(36px,6vw,64px)] leading-[0.98] font-black tracking-[-0.04em] text-balance">{post.metadata.title}</h1>
      <p className="max-w-[760px] text-[length:clamp(16px,2vw,19px)] leading-normal font-normal text-pretty text-mute">{post.metadata.summary}</p>

      <div className="mt-2 grid grid-cols-1 gap-5 min-[900px]:grid-cols-[1fr_290px]">
        <article className="flex flex-col gap-[18px] rounded-card border border-line bg-surface p-7">
          <div className="flex aspect-[16/8] items-end rounded-[20px] bg-[repeating-linear-gradient(135deg,var(--sunk)_0_12px,var(--hair)_12px_13px)] p-2.5">
            <span className="font-mono text-[11px] leading-none font-medium text-mute">PHOTO · grayscale</span>
          </div>
          <CustomMDX source={post.content} />
        </article>

        <aside className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5 rounded-card-sm border border-line bg-surface p-5">
            <span className="text-[11px] leading-none font-bold tracking-[0.16em] text-mute">PUBLISHED</span>
            <span className="text-[15px] leading-[1.3] font-bold">{formatLongDate(post.metadata.publishedAt)}</span>
          </div>

          <div className="flex flex-col gap-1.5 rounded-card-sm border border-line bg-surface p-5">
            <span className="text-[11px] leading-none font-bold tracking-[0.16em] text-mute">TEAM</span>
            <div className="mt-1.5 flex items-center gap-3">
              <Logo size={40} href={null} />
              <div>
                <span className="block text-[13px] leading-[1.3] font-bold">{company.name}</span>
                <span className="block text-xs leading-[1.3] font-normal text-mute">Logistics Operator</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start gap-3 rounded-card-sm bg-red p-5 text-white">
            <span className="text-lg leading-[1.2] font-extrabold">Have a shipment on the way?</span>
            <Button href="/tracking" variant="inverse">
              Track it →
            </Button>
          </div>

          {otherServices.length > 0 && (
            <div className="flex flex-col gap-1.5 rounded-card-sm border border-line bg-surface p-5">
              <span className="text-[11px] leading-none font-bold tracking-[0.16em] text-mute">MORE SOLUTIONS</span>
              <div className="mt-1 flex flex-col">
                {otherServices.map((s) => (
                  <Link key={s.slug} href={`/solutions/${s.slug}`} className="border-t border-line py-2 text-[13.5px] leading-[1.3] font-semibold text-ink no-underline hover:text-redink">
                    {s.metadata.title}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
