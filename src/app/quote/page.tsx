import type { Metadata } from "next";
import { QuoteWizard } from "@/components/quote/QuoteWizard";
import { getPosts } from "@/lib/utils";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Request a Quote",
  description:
    "Request a quote for customs clearance, road freight, consolidation, or cross-border transit — tell us your route and cargo, and our team replies by email.",
  path: "/quote",
  keywords: ["freight quote request", "customs clearance quote Tanzania", "road freight quote"],
  ogImage: { title: "Request a Quote.", tag: "QUOTE" },
});

export default function QuotePage() {
  const services = getPosts(["src", "content", "services"])
    .sort((a, b) => new Date(b.metadata.publishedAt).getTime() - new Date(a.metadata.publishedAt).getTime())
    .map((post) => ({ slug: post.slug, title: post.metadata.title }));

  return (
    <div className="mx-auto flex max-w-content flex-col gap-[22px] px-6 pt-[130px] pb-20 sm:px-[clamp(24px,5vw,56px)] sm:pt-[130px] sm:pb-[90px]">
      <div className="flex flex-col gap-3">
        <h1 className="text-[length:clamp(44px,6vw,64px)] leading-[0.98] font-black tracking-[-0.045em]">Request a quote.</h1>
        <p className="max-w-[560px] text-base leading-normal font-normal text-mute">
          Free advisory services, competitive rates, and tailored solutions for shipments of all sizes.
        </p>
      </div>
      <QuoteWizard services={services} />
    </div>
  );
}
