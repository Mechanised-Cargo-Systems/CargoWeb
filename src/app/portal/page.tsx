import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";
import { AnimatedField } from "@/components/ui/AnimatedField";
import { Logo } from "@/components/layout/Logo";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Client Portal",
  description:
    "The Mechanised Cargo Systems client portal — every shipment and document in one place — is coming soon. Track a shipment or request a quote in the meantime.",
  path: "/portal",
  ogImage: { title: "Client Portal — Coming Soon", tag: "PORTAL" },
});

export default function PortalPage() {
  return (
    <div className="mx-auto max-w-content px-6 pt-[130px] pb-20 sm:px-[clamp(24px,5vw,56px)] sm:pt-[150px] sm:pb-[110px]">
      <div className="relative mx-auto flex max-w-[640px] flex-col items-start gap-4 overflow-hidden rounded-panel border border-line p-[clamp(32px,6vw,64px)] text-left">
        <AnimatedField />
        <Logo size={56} href={null} className="relative z-1" />
        <span className="relative z-1 rounded-pill bg-wash px-2.5 py-[5px] text-[11px] leading-none font-bold tracking-[0.08em] text-redink">COMING SOON</span>
        <h1 className="relative z-1 text-[length:clamp(38px,6vw,56px)] leading-none font-black tracking-[-0.04em]">Client portal</h1>
        <p className="relative z-1 text-base leading-[1.55] font-normal text-mute">
          Every shipment, every document, in one place — sign in, see live status, and upload paperwork without
          emailing back and forth. We&apos;re building it now.
        </p>
        <div className="relative z-1 mt-2 flex flex-wrap gap-3">
          <Button href="/tracking" withArrow>
            Track a shipment
          </Button>
          <Button href="/quote" variant="secondary">
            Request a quote
          </Button>
        </div>
      </div>
    </div>
  );
}
