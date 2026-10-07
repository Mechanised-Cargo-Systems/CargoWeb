import { Button } from "@/components/ui/Button";
import { AnimatedField } from "@/components/ui/AnimatedField";
import { ArrowUpRightIcon } from "@/components/icons";
import { company } from "@/content/site";

export function Hero() {
  return (
    <section className="relative overflow-hidden px-6 pt-[150px] pb-[90px] sm:px-[clamp(24px,5vw,56px)] sm:pt-[160px] sm:pb-[90px]">
      <AnimatedField />
      <div className="relative z-1 mx-auto grid max-w-content grid-cols-1 gap-12 min-[900px]:grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] min-[900px]:items-center">
        <div className="flex animate-[mcsIn_0.6s_backwards] flex-col gap-3.5">
          <a
            href="https://www.wf-group.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="mb-2 inline-flex items-center gap-2 self-start rounded-pill border border-line bg-wash py-1.5 pr-2 pl-3.5 text-xs leading-none font-bold text-redink no-underline"
          >
            A Vetted WFG Global Partner
            <span className="inline-flex size-[22px] items-center justify-center rounded-pill bg-red text-white" aria-hidden="true">
              <ArrowUpRightIcon size={12} />
            </span>
          </a>
          <h1 className="text-[length:clamp(48px,9vw,104px)] leading-[0.92] font-black tracking-[-0.045em] text-balance">Seamless Cargo, Global Reach.</h1>
          <p className="mt-2 max-w-[560px] text-[length:clamp(16px,2vw,20px)] leading-[1.55] font-normal text-mute">
            For 30 years, we&apos;ve delivered leading logistics across Africa and beyond, centered in{" "}
            {company.location}. Our experienced team is always ahead of the curve, committed to your success.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button href="/tracking" withArrow>
              Track a shipment
            </Button>
            <Button href="#explore" variant="secondary">
              Find out more ↓
            </Button>
          </div>
        </div>

        <div className="relative h-[340px] sm:h-[460px]">
          <div className="flex h-full items-end rounded-panel border border-line bg-[repeating-linear-gradient(135deg,var(--sunk)_0_12px,var(--hair)_12px_13px)] p-3.5">
            <span className="font-mono text-[11px] leading-none font-medium text-mute">PHOTO · Dar es Salaam port · grayscale</span>
          </div>
          <div className="absolute top-6 -left-2 flex max-w-[220px] -rotate-3 items-center gap-3 rounded-card-sm border border-line bg-surface px-[18px] py-3.5 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.35)] max-sm:left-2">
            <span className="size-2.5 flex-none animate-[mcsPulse_1.6s_infinite] rounded-pill bg-red" aria-hidden="true" />
            <div>
              <span className="block font-mono text-[13px] leading-[1.3] font-semibold text-redink">MSKU 123456 7</span>
              <span className="block text-[11px] leading-[1.3] font-medium text-mute">In transit · sample</span>
            </div>
          </div>
          <div className="absolute -right-2 bottom-5 flex rotate-4 flex-col rounded-card-sm bg-red px-[18px] py-3.5 text-white shadow-[0_20px_40px_-20px_rgba(0,0,0,0.35)] max-sm:right-2">
            <span className="text-[32px] leading-none font-black tracking-[-0.03em]">{company.founded}</span>
            <span className="text-[11px] leading-[1.4] font-bold tracking-[0.14em]">SINCE</span>
          </div>
        </div>
      </div>
    </section>
  );
}
