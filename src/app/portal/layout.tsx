import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { buildMetadata } from "@/lib/seo";

/**
 * Portal section layout. The public Nav/Footer step aside for /portal/* (see
 * their pathname guard), and this layout owns a minimal top bar: logo back to
 * the marketing site, theme toggle. The authenticated shell with the bottom
 * floating pill nav (PortalPillNav + CommandPalette + NotificationBell) lives
 * in src/app/portal/(app)/layout.tsx and sits on top of this one for every
 * signed-in route.
 */
export const metadata: Metadata = buildMetadata({
  title: "Client Portal",
  description:
    "Sign in to the Mechanised Cargo Systems portal — a private workspace for your cargo requests, documents, and status updates.",
  path: "/portal",
  ogImage: { title: "Client Portal", tag: "PORTAL" },
});

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-bg text-ink">
      <header className="flex items-center justify-between px-6 pt-6 sm:px-10 sm:pt-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-pill border border-line bg-surface/80 px-3 py-2 text-[12.5px] leading-none font-bold text-ink no-underline backdrop-blur-sm transition-transform hover:-translate-y-0.5"
          aria-label="Back to the public site"
        >
          <Logo size={20} href={null} />
          <span className="hidden sm:inline">Back to site</span>
        </Link>
        <ThemeToggle />
      </header>
      {children}
    </div>
  );
}
