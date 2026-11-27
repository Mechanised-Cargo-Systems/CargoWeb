import type { Metadata } from "next";
import { Suspense } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { listRecentRequests } from "@/lib/data/requests";
import type { RequestRow } from "@/lib/data/requests";
import { TermsAcceptance } from "@/components/portal/TermsAcceptance";
import { buildMetadata } from "@/lib/seo";
import { ChipStrip } from "@/components/portal/widgets/ChipStrip";
import { MarketsWidget } from "@/components/portal/widgets/MarketsWidget";
import { WeatherWidget } from "@/components/portal/widgets/WeatherWidget";
import { CalendarWidget } from "@/components/portal/widgets/CalendarWidget";
import { YourActivityWidget } from "@/components/portal/widgets/YourActivityWidget";
import { PortStatusWidget } from "@/components/portal/widgets/PortStatusWidget";
import { BordersWidget, ICDsWidget, WeighbridgesWidget } from "@/components/portal/widgets/FacilityGridWidget";
import { WidgetSkeleton } from "@/components/portal/widgets/Widget";

export const metadata: Metadata = {
  ...buildMetadata({
    title: "Dashboard",
    description: "Your Mechanised Cargo Systems portal dashboard — markets, weather, calendar, and your activity at a glance.",
    path: "/portal/dashboard",
  }),
  robots: { index: false, follow: false },
};

/**
 * Dashboard — the portal's control-tower view. Widget framework (Chunk 4):
 * every widget is its own server component wrapped in Suspense, so one
 * slow source only slows its own tile — the shell and other widgets paint
 * immediately. Port/border/ICD widgets drop in during Chunk 5.
 */
export default async function DashboardPage() {
  // User read follows the same defensive if-block pattern as the layout.
  let email = "demo@mechanisedtz.com";
  let demoMode = true;
  let recentRequests: RequestRow[] = [];
  let needsTermsAcceptance = false;
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const [{ data }, requests, profileResult] = await Promise.all([
      supabase.auth.getUser(),
      listRecentRequests(5),
      supabase
        .from("profiles")
        .select("terms_accepted_at")
        .eq("id", (await supabase.auth.getUser()).data.user?.id ?? "")
        .maybeSingle(),
    ]);
    email = data.user?.email ?? "…";
    demoMode = false;
    recentRequests = requests;
    needsTermsAcceptance = profileResult.data?.terms_accepted_at == null;
  }

  const greetingName = email.includes("@") ? email.split("@")[0] : email;

  return (
    <>
      {needsTermsAcceptance && <TermsAcceptance />}
    <div className="mx-auto flex max-w-content flex-col gap-6 px-6 pt-8 sm:px-10 sm:pt-12">
      <header className="flex flex-col gap-1.5">
        <span className="self-start rounded-pill border border-line bg-wash px-3 py-1.5 text-[10.5px] leading-none font-bold tracking-[0.14em] text-redink">
          DASHBOARD
        </span>
        <h1 className="text-[length:clamp(30px,4vw,44px)] leading-[1.02] font-black tracking-[-0.03em]">
          Welcome back, <span className="text-redink">{greetingName}</span>.
        </h1>
        <p className="max-w-[640px] text-[14px] leading-[1.55] font-normal text-mute">
          Live operational data, your activity, and the tools you reach for most — on one page. Everything here
          refreshes on its own; nothing waits for you to hit reload.
        </p>
      </header>

      {/* Today's numbers — horizontally scrollable on mobile so a quick scan is still possible on narrow screens. */}
      <ChipStrip />

      {/* Main widget grid. Each card is its own Suspense boundary so a slow
          upstream (AIS feed, currency CDN, weather API) never blocks the
          others — the shell + fast widgets paint immediately. */}
      <div className="grid grid-cols-1 gap-4 min-[720px]:grid-cols-2 min-[1080px]:grid-cols-3">
        <Suspense fallback={<WidgetSkeleton heading="Ports" />}>
          <PortStatusWidget />
        </Suspense>
        <Suspense fallback={<WidgetSkeleton heading="Markets" />}>
          <MarketsWidget />
        </Suspense>
        <Suspense fallback={<WidgetSkeleton heading="Weather" />}>
          <WeatherWidget />
        </Suspense>
        <Suspense fallback={<WidgetSkeleton heading="Border posts" />}>
          <BordersWidget />
        </Suspense>
        <Suspense fallback={<WidgetSkeleton heading="ICDs" />}>
          <ICDsWidget />
        </Suspense>
        <Suspense fallback={<WidgetSkeleton heading="Weighbridges" />}>
          <WeighbridgesWidget />
        </Suspense>
        <Suspense fallback={<WidgetSkeleton heading="Calendar" />}>
          <CalendarWidget />
        </Suspense>
      </div>

      <YourActivityWidget demoMode={demoMode} items={recentRequests} />
    </div>
    </>
  );
}
