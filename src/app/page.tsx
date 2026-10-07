import type { Metadata } from "next";
import { Hero } from "@/components/home/Hero";
import { ExploreGrid } from "@/components/home/ExploreGrid";
import { ProcessSteps } from "@/components/home/ProcessSteps";
import { QuoteEstimator } from "@/components/home/QuoteEstimator";
import { SolutionsTeaser } from "@/components/home/SolutionsTeaser";
import { DocsChecklist } from "@/components/home/DocsChecklist";
import { TrackingWidget } from "@/components/home/TrackingWidget";
import { Faq } from "@/components/home/Faq";
import { FinalCta } from "@/components/home/FinalCta";
import { buildMetadata } from "@/lib/seo";
import { company } from "@/content/site";
import { getRequiredDocuments } from "@/lib/documents";

export const metadata: Metadata = buildMetadata({
  description: `${company.name} is a Tanzanian freight forwarder handling road freight trucking, customs clearance, container consolidation, and cross-border transit from ${company.location} since ${company.founded}. Get an instant quote, track a container, or see what documents you need.`,
  path: "/",
  keywords: [
    "container tracking Tanzania",
    "shipment tracking Dar es Salaam",
    "freight quote estimator",
    "import export documents Tanzania",
  ],
  ogImage: { title: "Seamless Cargo, Global Reach." },
});

export default function Home() {
  // Computed server-side so the default checklist is real, crawlable HTML —
  // not an empty shell that only fills in after client-side JS fetches it.
  const defaultDocuments = getRequiredDocuments({ direction: "import", mode: "sea", cargoType: "general" });

  return (
    <>
      <Hero />
      <ExploreGrid />
      <ProcessSteps />
      <QuoteEstimator />
      <SolutionsTeaser />
      <DocsChecklist initialResult={defaultDocuments} />
      <TrackingWidget />
      <Faq />
      <FinalCta />
    </>
  );
}
