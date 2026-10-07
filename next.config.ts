import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pins the workspace root so Next.js doesn't get confused by the unrelated
  // lockfile that lives in the parent user directory.
  outputFileTracingRoot: process.cwd(),

  async redirects() {
    return [
      { source: "/about", destination: "/company", permanent: true },
      // Service slugs were renamed off their raw MDX filenames to kebab-case —
      // the two with "&" were actually unreachable (broken production routing),
      // the other two just didn't match the new convention. Redirect all four
      // so no bookmark, backlink, or crawled URL dead-ends.
      {
        source: "/solutions/Deconsolidation&Consolidation",
        destination: "/solutions/deconsolidation-consolidation",
        permanent: true,
      },
      {
        source: "/solutions/Import&ExportCustomsClearance",
        destination: "/solutions/import-export-customs-clearance",
        permanent: true,
      },
      {
        source: "/solutions/RoadFreightServices",
        destination: "/solutions/road-freight-services",
        permanent: true,
      },
      {
        source: "/solutions/TransitAndBondTruckServices",
        destination: "/solutions/transit-and-bond-truck-services",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
