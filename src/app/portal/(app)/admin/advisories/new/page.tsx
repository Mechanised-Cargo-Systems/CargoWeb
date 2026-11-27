import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUserIsAdmin } from "@/lib/data/admin";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { NotConfigured } from "@/components/portal/NotConfigured";
import { AdvisoryForm } from "@/components/portal/admin/AdvisoryForm";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildMetadata({ title: "New advisory · Admin", description: "Compose a new portal advisory.", path: "/portal/admin/advisories/new" }),
  robots: { index: false, follow: false },
};

export default async function NewAdvisoryPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto px-6 pt-10 pb-20 sm:px-10 sm:pt-16">
        <NotConfigured />
      </div>
    );
  }
  if (!(await currentUserIsAdmin())) notFound();

  return (
    <div className="mx-auto flex max-w-[880px] flex-col gap-6 px-6 pt-10 sm:px-10 sm:pt-14">
      <nav aria-label="Breadcrumb" className="text-[12.5px] leading-none font-medium text-mute">
        <Link href="/portal/admin/advisories" className="text-mute no-underline hover:text-redink">
          Admin · Advisories
        </Link>{" "}
        / <b className="text-ink">New</b>
      </nav>
      <header className="flex flex-col gap-1.5">
        <span className="self-start rounded-pill border border-red bg-red px-3 py-1.5 text-[10.5px] leading-none font-bold tracking-[0.14em] text-white">
          NEW ADVISORY
        </span>
        <h1 className="text-[length:clamp(28px,4vw,42px)] leading-[1.05] font-black tracking-[-0.025em]">
          Compose a new post.
        </h1>
        <p className="max-w-[560px] text-[14px] leading-[1.55] font-normal text-mute">
          Drafts stay private until you publish. Keep summaries short; put the depth in the body with headings
          and lists.
        </p>
      </header>
      <AdvisoryForm />
    </div>
  );
}
