import type { Metadata } from "next";
import Link from "next/link";
import { NewRequestForm } from "@/components/portal/requests/NewRequestForm";
import { buildMetadata } from "@/lib/seo";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { NotConfigured } from "@/components/portal/NotConfigured";
import { savedLocations } from "@/lib/data/requests";

export const metadata: Metadata = {
  ...buildMetadata({ title: "New request", description: "Start a new cargo request.", path: "/portal/requests/new" }),
  robots: { index: false, follow: false },
};

export default async function NewRequestPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto px-6 pt-10 pb-20 sm:px-10 sm:pt-16">
        <NotConfigured reason="Request submission unlocks once the portal's backend is live. Try again shortly." />
      </div>
    );
  }
  const { origins, destinations } = await savedLocations(20);
  return (
    <div className="mx-auto flex max-w-[840px] flex-col gap-5 px-6 pt-10 sm:px-10 sm:pt-14">
      <nav aria-label="Breadcrumb" className="text-[12.5px] leading-none font-medium text-mute">
        <Link href="/portal/requests" className="text-mute no-underline hover:text-redink">
          Requests
        </Link>{" "}
        / <b className="text-ink">New</b>
      </nav>
      <header className="flex flex-col gap-1.5">
        <span className="self-start rounded-pill border border-line bg-wash px-3 py-1.5 text-[10.5px] leading-none font-bold tracking-[0.14em] text-redink">
          NEW REQUEST
        </span>
        <h1 className="text-[length:clamp(28px,4vw,42px)] leading-[1.05] font-black tracking-[-0.025em]">
          Tell us what you&apos;re moving.
        </h1>
        <p className="max-w-[560px] text-[14px] leading-[1.55] font-normal text-mute">
          Only the title is required — everything else helps us quote faster, but you can leave it blank and
          we&apos;ll pick it up in the thread. Saved drafts stay private to you.
        </p>
      </header>
      <NewRequestForm savedOrigins={origins} savedDestinations={destinations} />
    </div>
  );
}
