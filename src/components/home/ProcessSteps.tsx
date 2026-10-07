import Link from "next/link";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { SearchIcon, TableIcon, GlobeIcon, TrackingIcon, type IconProps } from "@/components/icons";

const STEPS: { icon: (props: IconProps) => React.ReactElement; title: string; body: string; href: string }[] = [
  {
    icon: SearchIcon,
    title: "Tell us what you're moving",
    body: "Pick a mode and destination in the estimator below — get a ballpark cost and transit time in seconds.",
    href: "#quote",
  },
  {
    icon: TableIcon,
    title: "Get your documents in order",
    body: "Use the checklist below to see exactly what's required for your shipment before it reaches the port.",
    href: "#documents",
  },
  {
    icon: GlobeIcon,
    title: "We clear it through customs",
    body: "Our team handles TANCIS declarations, customs brokerage, and cross-border transit on your behalf.",
    href: "/solutions",
  },
  {
    icon: TrackingIcon,
    title: "Track it to your door",
    body: "Follow your container or shipment status in real time, from departure to final delivery.",
    href: "/tracking",
  },
];

export function ProcessSteps() {
  return (
    <section id="how-it-works" className="scroll-mt-25 px-6 pt-10 pb-15 sm:px-[clamp(24px,5vw,56px)] sm:pt-10 sm:pb-20">
      <div className="mx-auto max-w-content">
        <SectionHeader eyebrow="HOW IT WORKS" title="From first question to final delivery." />
        <ol className="grid list-none grid-cols-1 gap-4 min-[900px]:grid-cols-4 min-[900px]:gap-5">
          {STEPS.map((step, index) => (
            <li key={step.title} className="relative">
              <Link href={step.href} className="flex h-full flex-col gap-2.5 rounded-card-sm border border-line bg-surface p-[22px] text-ink no-underline [transition:transform_0.25s_cubic-bezier(0.25,0.1,0.25,1),border-color_0.2s_ease] hover:-translate-y-[3px] hover:border-red">
                <span className="font-mono text-[11px] leading-none font-bold tracking-[0.08em] text-mute">{String(index + 1).padStart(2, "0")}</span>
                <span className="inline-flex size-10 items-center justify-center rounded-[13px] bg-wash text-redink" aria-hidden="true">
                  <step.icon size={20} />
                </span>
                <span className="text-base leading-tight font-extrabold">{step.title}</span>
                <p className="text-[13.5px] leading-normal font-normal text-mute">{step.body}</p>
              </Link>
              {index < STEPS.length - 1 && <span className="hidden min-[900px]:absolute min-[900px]:top-14 min-[900px]:-right-5 min-[900px]:z-1 min-[900px]:block min-[900px]:h-0.5 min-[900px]:w-5 min-[900px]:bg-hair" aria-hidden="true" />}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
