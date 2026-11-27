import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUserIsAdmin } from "@/lib/data/admin";
import { listAllAdvisories } from "@/lib/data/advisories";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { NotConfigured } from "@/components/portal/NotConfigured";
import { AdvisoryRowActions } from "@/components/portal/admin/AdvisoryRowActions";
import { buildMetadata } from "@/lib/seo";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  ...buildMetadata({ title: "Advisories · Admin", description: "Manage portal advisories.", path: "/portal/admin/advisories" }),
  robots: { index: false, follow: false },
};

export default async function AdminAdvisoriesPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto px-6 pt-10 pb-20 sm:px-10 sm:pt-16">
        <NotConfigured />
      </div>
    );
  }
  // 404 for non-admins — don't advertise the admin area.
  if (!(await currentUserIsAdmin())) notFound();

  const rows = await listAllAdvisories();
  const drafts = rows.filter((r) => !r.published);
  const published = rows.filter((r) => r.published);

  return (
    <div className="mx-auto flex max-w-content flex-col gap-6 px-6 pt-10 sm:px-10 sm:pt-14">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="self-start rounded-pill border border-red bg-red px-3 py-1.5 text-[10.5px] leading-none font-bold tracking-[0.14em] text-white">
              ADMIN · ADVISORIES
            </span>
            <h1 className="text-[length:clamp(30px,5vw,48px)] leading-[0.98] font-black tracking-[-0.03em]">
              Corridor advisories.
            </h1>
            <p className="max-w-[640px] text-[14px] leading-[1.55] font-normal text-mute">
              Draft, publish, unpublish, or delete advisories. Drafts stay invisible to members until published.
              Legacy MDX posts in the repo still render in the public feed alongside these.
            </p>
          </div>
          <Link
            href="/portal/admin/advisories/new"
            className="inline-flex items-center gap-2 rounded-pill border border-red bg-red px-4 py-2 text-[12.5px] leading-none font-extrabold text-white no-underline transition-transform hover:-translate-y-0.5"
          >
            + New advisory
          </Link>
        </div>
      </header>

      <Section label="DRAFTS" rows={drafts} emptyCopy="No drafts right now." />
      <Section label="PUBLISHED" rows={published} emptyCopy="Nothing published yet through the portal (MDX posts still render on the public feed)." />
    </div>
  );
}

function Section({
  label,
  rows,
  emptyCopy,
}: {
  label: string;
  rows: Array<{
    id: string;
    slug: string;
    title: string;
    summary: string;
    tag: string | null;
    published: boolean;
    published_at: string | null;
    updated_at: string;
  }>;
  emptyCopy: string;
}) {
  return (
    <section className="flex flex-col gap-2">
      <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute">{label}</span>
      {rows.length === 0 ? (
        <div className="rounded-card border border-dashed border-line bg-sunk/40 p-5 text-[13px] text-mute">{emptyCopy}</div>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex flex-col gap-2 rounded-card border border-line bg-surface p-4 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  {row.tag && (
                    <span className="rounded-pill bg-wash px-2 py-0.5 text-[10px] leading-none font-bold tracking-[0.12em] text-redink">
                      {row.tag}
                    </span>
                  )}
                  <span
                    className={cn(
                      "rounded-pill px-2 py-0.5 text-[10px] leading-none font-bold tracking-[0.12em]",
                      row.published ? "bg-sunk text-ink" : "bg-wash text-redink",
                    )}
                  >
                    {row.published ? "LIVE" : "DRAFT"}
                  </span>
                  <span className="font-mono text-[10.5px] leading-none text-mute">/{row.slug}</span>
                </div>
                <h2 className="truncate text-[15px] leading-tight font-extrabold text-ink">{row.title}</h2>
                <p className="text-[12.5px] leading-[1.45] font-normal text-mute">{row.summary}</p>
                <span className="text-[10.5px] leading-none font-medium text-mute">
                  {row.published && row.published_at
                    ? `Published ${new Date(row.published_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`
                    : `Updated ${new Date(row.updated_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`}
                </span>
              </div>
              <AdvisoryRowActions id={row.id} slug={row.slug} title={row.title} published={row.published} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
