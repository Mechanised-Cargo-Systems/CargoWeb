import type { Metadata } from "next";
import { getPosts } from "@/lib/utils";
import { company } from "@/content/site";
import { SolutionsBrowser } from "@/components/solutions/SolutionsBrowser";
import { CtaBanner } from "@/components/ui/CtaBanner";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Solutions",
  description: `What ${company.name} moves, and how — import/export customs clearance, road freight trucking, container deconsolidation & consolidation, and cross-border transit and bond truck services.`,
  path: "/solutions",
  keywords: [
    "import export customs clearance",
    "road freight trucking services",
    "container deconsolidation consolidation",
    "transit and bond truck services",
  ],
  ogImage: { title: "What We Move, And How.", tag: "SOLUTIONS" },
});

export default function SolutionsPage() {
  const services = getPosts(["src", "content", "services"]).sort(
    (a, b) => new Date(b.metadata.publishedAt).getTime() - new Date(a.metadata.publishedAt).getTime(),
  );

  const items = services.map((service, index) => ({
    slug: service.slug,
    number: String(index + 1).padStart(2, "0"),
    title: service.metadata.title,
    summary: service.metadata.summary,
    tag: service.metadata.tag ?? "",
  }));

  return (
    <div className="relative mx-auto flex max-w-content flex-col gap-7 px-6 pt-[130px] pb-20 sm:px-[clamp(24px,5vw,56px)] sm:pt-[130px] sm:pb-[90px]">
      <div className="pointer-events-none absolute -top-15 left-1/2 -z-1 h-[420px] w-[min(900px,160vw)] -translate-x-1/2 bg-[radial-gradient(closest-side,var(--glow),transparent)]" aria-hidden="true" />
      <div className="flex flex-col gap-3.5">
        <span className="self-start rounded-pill bg-wash px-2.5 py-[5px] text-[11px] leading-none font-bold tracking-[0.08em] text-redink">SOLUTIONS · {items.length} SERVICES</span>
        <h1 className="text-[length:clamp(40px,7vw,72px)] leading-[0.95] font-black tracking-[-0.045em]">
          What we move,
          <br />
          and how.
        </h1>
      </div>

      <SolutionsBrowser items={items} />

      <CtaBanner
        title="Not sure which service fits?"
        body="Free advisory services, competitive rates, and tailored solutions for shipments of all sizes and complexities."
        actions={[{ label: "Email us →", href: `mailto:${company.email}` }]}
      />
    </div>
  );
}
