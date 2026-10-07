import type { Metadata } from "next";
import { NetworkExplorer } from "@/components/network/NetworkExplorer";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Network",
  description:
    "Rooted in Dar es Salaam, reaching further — our network across Dar es Salaam Port, JNIA, regional road corridors, and the World Freight Group's global partner network.",
  path: "/network",
  keywords: ["Dar es Salaam port", "JNIA air cargo", "regional freight corridors East Africa"],
  ogImage: { title: "Rooted in Dar es Salaam. Reaching Further.", tag: "NETWORK" },
});

export default function NetworkPage() {
  return (
    <div className="mx-auto flex max-w-content flex-col gap-5 px-6 pt-[130px] pb-20 sm:px-[clamp(24px,5vw,56px)] sm:pt-[130px] sm:pb-[90px]">
      <div className="flex flex-col gap-3">
        <span className="self-start rounded-pill bg-wash px-2.5 py-[5px] text-[11px] leading-none font-bold tracking-[0.08em] text-redink">NETWORK</span>
        <h1 className="max-w-[900px] text-[length:clamp(40px,6vw,60px)] leading-[0.98] font-black tracking-[-0.045em]">Rooted in Dar es Salaam. Reaching further.</h1>
      </div>
      <NetworkExplorer />
    </div>
  );
}
