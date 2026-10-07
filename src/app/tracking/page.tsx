import { Suspense } from "react";
import type { Metadata } from "next";
import { TrackingPageContent } from "@/components/tracking/TrackingPageContent";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Track a Shipment",
  description:
    "Enter a Bill of Lading number to track your container shipment in real time — live status, vessel, route, and container-level detail for cargo moving through Tanzania.",
  path: "/tracking",
  keywords: [
    "bill of lading tracking",
    "container tracking number",
    "track shipment Tanzania",
    "vessel tracking Dar es Salaam",
  ],
  ogImage: { title: "Where's My Container?", tag: "TRACKING" },
});

export default function TrackingPage() {
  return (
    <Suspense>
      <TrackingPageContent />
    </Suspense>
  );
}
