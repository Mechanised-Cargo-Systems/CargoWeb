import { Suspense } from "react";
import { AnimatedField } from "@/components/ui/AnimatedField";
import { AuthForm } from "@/components/portal/AuthForm";
import { NotConfigured } from "@/components/portal/NotConfigured";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { company } from "@/content/site";

/**
 * Sign-in / sign-up landing. Middleware redirects authenticated users to
 * /portal/dashboard before this page renders, so if you see it you're
 * signed out. The three "why sign in" tiles make this feel like a
 * doorway rather than a login prompt — they're the first impression
 * strangers see of what the portal is.
 *
 * Auth model: email + password, with a one-time email confirmation on
 * signup. Return visitors sign in with password; the confirmation link
 * only appears once per account, when they first create it.
 */
export default async function PortalLandingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const sp = await searchParams;

  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto px-6 pt-10 pb-20 sm:px-10 sm:pt-16">
        <NotConfigured />
      </div>
    );
  }

  return (
    <div className="relative mx-auto grid max-w-content grid-cols-1 items-center gap-10 px-6 pt-10 pb-20 sm:gap-14 sm:px-10 sm:pt-16 sm:pb-24 min-[960px]:grid-cols-[1.1fr_1fr]">
      <div className="relative z-1 flex flex-col gap-4">
        <span className="self-start rounded-pill border border-line bg-wash px-3 py-1.5 text-[11px] leading-none font-bold tracking-[0.12em] text-redink">
          CLIENT PORTAL
        </span>
        <h1 className="text-[length:clamp(40px,7vw,80px)] leading-[0.95] font-black tracking-[-0.045em] text-balance">
          Your cargo,<br />
          <span className="text-redink">in one workspace.</span>
        </h1>
        <p className="max-w-[520px] text-[length:clamp(15px,1.6vw,17px)] leading-[1.55] font-normal text-mute">
          One private workspace for every cargo conversation with {company.shortName} — from first brief to
          handover. Nothing gets lost in email, and both sides see the same thread.
        </p>

        <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {[
            { title: "One thread per request", body: "Brief, docs, quote, revisions — all in one place." },
            { title: "Live operations data", body: "Port, border, ICD and weather status without leaving the dashboard." },
            { title: "We reply here", body: "Status, messages, and attachments arrive in-portal and by email." },
          ].map((item) => (
            <li
              key={item.title}
              className="rounded-[20px] border border-line bg-surface/70 p-3.5 backdrop-blur-sm"
            >
              <span className="block text-[13.5px] leading-tight font-extrabold text-ink">{item.title}</span>
              <span className="mt-1 block text-[12.5px] leading-[1.4] font-normal text-mute">{item.body}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative z-1 flex flex-col gap-4 rounded-panel border border-line bg-surface p-[clamp(20px,3vw,32px)] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.35)]">
        <Suspense fallback={<AuthFormSkeleton />}>
          <AuthForm next={sp.next} initialError={sp.error ?? null} />
        </Suspense>
        <p className="mt-2 border-t border-line pt-3 text-[12px] leading-[1.45] font-normal text-mute">
          By creating an account you agree to our terms. A full Terms & Privacy document lands before first submission.
        </p>
      </div>

      {/* Truck convoy background — same art as the public hero, tied to design tokens. */}
      <div className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
        <AnimatedField />
      </div>
    </div>
  );
}

function AuthFormSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      <div className="h-7 w-32 animate-pulse rounded-pill bg-sunk" />
      <div className="h-3 w-20 animate-pulse rounded-pill bg-sunk" />
      <div className="h-[52px] animate-pulse rounded-input bg-sunk" />
      <div className="h-3 w-20 animate-pulse rounded-pill bg-sunk" />
      <div className="h-[52px] animate-pulse rounded-input bg-sunk" />
      <div className="h-[46px] w-32 animate-pulse rounded-button bg-sunk" />
    </div>
  );
}
