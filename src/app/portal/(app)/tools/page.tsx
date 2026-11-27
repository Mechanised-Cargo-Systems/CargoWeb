import type { Metadata } from "next";
import { ToolsGrid } from "@/components/portal/tools/ToolsGrid";
import { getMarkets } from "@/lib/data/markets";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildMetadata({
    title: "Tools",
    description: "Freight calculators and references — CBM, container fit, chargeable weight, duty estimator, incoterms, HS codes, currency converter, lane planner, document checklist, PDF merge.",
    path: "/portal/tools",
  }),
  robots: { index: false, follow: false },
};

/**
 * Tools grid — ten self-contained calculators + references, each opening in a
 * modal so you never lose dashboard context. The server fetches the live
 * markets snapshot once per request so the currency converter can show real
 * TZS/USD/EUR rates without a second round-trip.
 */
export default async function ToolsPage() {
  const outcome = await getMarkets();
  const snapshot = outcome.ok ? { rates: outcome.data.rates } : null;

  return (
    <div className="mx-auto flex max-w-content flex-col gap-6 px-6 pt-10 sm:px-10 sm:pt-14">
      <header className="flex flex-col gap-1.5">
        <span className="self-start rounded-pill border border-line bg-wash px-3 py-1.5 text-[11px] leading-none font-bold tracking-[0.12em] text-redink">
          TOOLS
        </span>
        <h1 className="text-[length:clamp(32px,5vw,52px)] leading-[0.98] font-black tracking-[-0.03em]">
          Freight calculators & references.
        </h1>
        <p className="max-w-[620px] text-[14px] leading-[1.55] font-normal text-mute">
          Ten calculators and lookups for the paperwork and math most Tanzanian shippers run on a weekly basis.
          Each one opens in a modal — so you can jump in, compute, and keep moving.
        </p>
      </header>
      <ToolsGrid marketsSnapshot={snapshot} />
    </div>
  );
}
