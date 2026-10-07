import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The page you are looking for does not exist.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-content grid-cols-1 gap-4 px-6 pt-[150px] pb-20 sm:grid-cols-2 sm:px-10 sm:pt-[150px] sm:pb-20">
      <div className="flex min-h-[260px] -rotate-1 items-end overflow-hidden rounded-panel bg-red px-10 py-8 text-white sm:min-h-[420px]">
        <span className="text-[length:clamp(120px,22vw,260px)] leading-[0.8] font-black tracking-[-0.06em]">404</span>
      </div>
      <div className="flex flex-col justify-end gap-3.5 rounded-panel border border-line bg-surface p-10">
        <h1 className="text-[length:clamp(32px,5vw,52px)] leading-none font-black tracking-[-0.04em]">Page Not Found</h1>
        <p className="text-[17px] leading-normal font-normal text-mute">The page you are looking for does not exist.</p>
        <Button href="/" withArrow className="mt-1.5 self-start">
          Back to home
        </Button>
      </div>
    </div>
  );
}
