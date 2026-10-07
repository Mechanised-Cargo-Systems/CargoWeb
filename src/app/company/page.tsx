import type { Metadata } from "next";
import { company, bookCallUrl } from "@/content/site";
import { AnimatedField } from "@/components/ui/AnimatedField";
import { AwardsGallery } from "@/components/company/AwardsGallery";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Company",
  description: `Meet ${company.name}, a Tanzanian clearing and forwarding agent and road freight operator based in ${company.location} since ${company.founded} — World Freight Group and Tanzania Revenue Authority award winner.`,
  path: "/company",
  keywords: [
    "about Mechanised Cargo Systems",
    "World Freight Group Tanzania",
    "Tanzania Revenue Authority award",
    "clearing and forwarding company Dar es Salaam",
  ],
  ogImage: { title: "Tanzania's Clearing & Forwarding Partner Since 1991", tag: "COMPANY" },
});

const REASONS = [
  {
    title: "Proven Experience",
    tagline: "Decades of moving the world, one shipment at a time.",
    body: "Over 31 years and counting of consistent performance in customs clearance, freight forwarding, and cargo handling.",
  },
  {
    title: "Industry-Validated Reliability",
    tagline: "Where recognition meets relentless dedication.",
    body: "Multiple industry recognitions, including Regional Winner Africa from the World Freight Group and Tanzania Revenue Authority awards.",
  },
  {
    title: "Strong Relationships",
    tagline: "The right connections move cargo faster.",
    body: "Long-standing partnerships with customs officials, port authorities, and international freight agents — ensuring your shipments move quickly and smoothly.",
  },
  {
    title: "Personalized Support",
    tagline: "Every shipment gets the VIP treatment.",
    body: "Free advisory services, competitive rates, and tailored solutions for shipments of all sizes and complexities.",
  },
];

const AWARDS = [
  { src: "/images/achievements/1.jpg", year: "2008", title: "World Freight Group — Regional Winner Africa" },
  { src: "/images/achievements/2.jpg", year: "2009", title: "TICTS — Outstanding Container Clearing Performance" },
  { src: "/images/achievements/3.jpg", year: "2010", title: "World Freight Group — Regional Winner Africa" },
  { src: "/images/achievements/4.jpg", year: "2012", title: "World Freight Group — Regional Winner Africa" },
  { src: "/images/achievements/5.jpg", year: "2013", title: "World Freight Group — Tanzania Membership" },
  { src: "/images/achievements/6.jpg", year: "2013", title: "Tanzania Revenue Authority — 7th Taxpayer's Day" },
];

const VALUES = [
  {
    title: "Mission",
    body: "Deliver fast, secure, and transparent cargo handling — supported by innovative technology, a skilled team, and a customer-first approach.",
  },
  {
    title: "Vision",
    body: "East Africa's most trusted, tech-driven logistics partner, enabling businesses to move goods across borders effortlessly.",
  },
  {
    title: "Future",
    body: "Every consignment is a commitment. We treat it with the same care, urgency, and attention as if it were our own.",
  },
];

export default function CompanyPage() {
  return (
    <div className="mx-auto grid max-w-content grid-cols-1 gap-8 px-6 pt-[130px] pb-15 min-[900px]:grid-cols-[220px_1fr] min-[900px]:px-10 min-[900px]:pt-[130px] min-[900px]:pb-20">
      <aside className="hidden min-[900px]:sticky min-[900px]:top-[110px] min-[900px]:flex min-[900px]:flex-col min-[900px]:gap-1 min-[900px]:self-start min-[900px]:pt-3">
        <span className="mb-2.5 text-[11px] leading-none font-bold tracking-[0.16em] text-mute">ON THIS PAGE</span>
        <a href="#introduction" className="rounded-[14px] px-3.5 py-2.5 text-sm leading-none font-semibold text-mute no-underline data-[current=true]:bg-wash2 data-[current=true]:font-bold data-[current=true]:text-redink" data-current="true">
          Introduction
        </a>
        <a href="#why-choose-us" className="rounded-[14px] px-3.5 py-2.5 text-sm leading-none font-semibold text-mute no-underline data-[current=true]:bg-wash2 data-[current=true]:font-bold data-[current=true]:text-redink">
          Why choose us
        </a>
        <a href="#values" className="rounded-[14px] px-3.5 py-2.5 text-sm leading-none font-semibold text-mute no-underline data-[current=true]:bg-wash2 data-[current=true]:font-bold data-[current=true]:text-redink">
          Values
        </a>
        <a href={bookCallUrl} className="mt-5 flex justify-between rounded-2xl border border-line bg-surface px-4 py-3.5 text-sm leading-none font-bold text-ink no-underline" target="_blank" rel="noopener noreferrer">
          <span>Book a call</span>
          <span aria-hidden="true">↗</span>
        </a>
      </aside>

      <div className="flex flex-col gap-7">
        <section id="introduction" className="relative flex flex-col gap-5 overflow-hidden rounded-panel border border-line bg-surface p-[clamp(28px,5vw,44px)]">
          <AnimatedField blob={false} />
          <span className="relative z-1 self-start rounded-pill bg-wash px-2.5 py-[5px] text-[11px] leading-none font-bold tracking-[0.08em] text-redink">COMPANY</span>
          <h1 className="relative z-1 text-[length:clamp(36px,6vw,60px)] leading-[0.98] font-black tracking-[-0.04em]">Tanzania&apos;s Trusted Clearing &amp; Forwarding Partner</h1>
          <p className="relative z-1 max-w-[680px] text-[16.5px] leading-[1.6] font-normal text-pretty">
            Since 1991, we have consistently expanded our capabilities and client base to lead Dar es Salaam&apos;s
            customs clearance and freight forwarding sector. We offer a full spectrum of services, including
            air/ocean import/export, customs brokerage, break bulk, and comprehensive long/short haulage for all
            cargo types. Our deep-rooted operational strength at JNIA, cultivated over 30 years and counting through
            robust relationships with key authorities, stakeholders and partners guarantees rapid and seamless
            customs and airport operations.
          </p>
          <p className="relative z-1 max-w-[680px] text-[16.5px] leading-[1.6] font-normal text-pretty text-mute">
            Awarded multiple times by the World Freight Group and Tanzania Revenue Authority, our reputation is
            built on speed, precision, and trust. We are also among Tanzania&apos;s top ten operators using
            computerized customs clearance (TESWS), ensuring fast and compliant operations.
          </p>
        </section>

        <section id="why-choose-us">
          <h2 className="mb-5 text-[length:clamp(24px,3.5vw,32px)] leading-none font-black tracking-[-0.03em]">Why choose us</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {REASONS.map((reason) => (
              <div key={reason.title} className="flex flex-col gap-2 rounded-card-sm border border-line bg-surface p-[22px]">
                <span className="text-[17px] leading-[1.2] font-extrabold">{reason.title}</span>
                <span className="text-sm leading-[1.3] font-bold text-redink">{reason.tagline}</span>
                <span className="text-sm leading-[1.55] font-normal text-mute">{reason.body}</span>
              </div>
            ))}
          </div>
        </section>

        <AwardsGallery awards={AWARDS} />

        <section id="values">
          <h2 className="mb-5 text-[length:clamp(24px,3.5vw,32px)] leading-none font-black tracking-[-0.03em]">Values</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {VALUES.map((value) => (
              <div key={value.title} className="flex flex-col gap-2.5 rounded-card-sm border border-line bg-wash p-[22px]">
                <span className="text-xl leading-none font-extrabold text-redink">{value.title}</span>
                <span className="text-sm leading-[1.55] font-normal">{value.body}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
