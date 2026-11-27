import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUserIsAdmin } from "@/lib/data/admin";
import { getAdvisoryById } from "@/lib/data/advisories";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { NotConfigured } from "@/components/portal/NotConfigured";
import { AdvisoryForm } from "@/components/portal/admin/AdvisoryForm";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildMetadata({ title: "Edit advisory · Admin", description: "Edit a portal advisory.", path: "/portal/admin/advisories" }),
  robots: { index: false, follow: false },
};

export default async function EditAdvisoryPage({ params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto px-6 pt-10 pb-20 sm:px-10 sm:pt-16">
        <NotConfigured />
      </div>
    );
  }
  if (!(await currentUserIsAdmin())) notFound();

  const { id } = await params;
  const advisory = await getAdvisoryById(id);
  if (!advisory) notFound();

  return (
    <div className="mx-auto flex max-w-[880px] flex-col gap-6 px-6 pt-10 sm:px-10 sm:pt-14">
      <nav aria-label="Breadcrumb" className="text-[12.5px] leading-none font-medium text-mute">
        <Link href="/portal/admin/advisories" className="text-mute no-underline hover:text-redink">
          Admin · Advisories
        </Link>{" "}
        / <b className="text-ink">Edit</b>
      </nav>
      <header className="flex flex-col gap-1.5">
        <span className="self-start rounded-pill border border-red bg-red px-3 py-1.5 text-[10.5px] leading-none font-bold tracking-[0.14em] text-white">
          EDIT ADVISORY
        </span>
        <h1 className="truncate text-[length:clamp(26px,3.5vw,38px)] leading-[1.1] font-black tracking-[-0.025em]">
          {advisory.title}
        </h1>
        <p className="text-[12.5px] leading-[1.5] font-medium text-mute">
          {advisory.published ? "LIVE" : "DRAFT"} · /{advisory.slug}
        </p>
      </header>
      <AdvisoryForm
        initial={{
          id: advisory.id,
          slug: advisory.slug,
          title: advisory.title,
          summary: advisory.summary,
          body_html: advisory.body_html,
          tag: advisory.tag,
        }}
      />
    </div>
  );
}
