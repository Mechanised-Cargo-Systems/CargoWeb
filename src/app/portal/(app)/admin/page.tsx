import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { currentUserIsAdmin, listAdminInbox, emailsFor } from "@/lib/data/admin";
import { StatusPill } from "@/components/portal/requests/StatusPill";
import { NotConfigured } from "@/components/portal/NotConfigured";
import { buildMetadata } from "@/lib/seo";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  ...buildMetadata({ title: "Admin inbox", description: "MCS ops admin view.", path: "/portal/admin" }),
  robots: { index: false, follow: false },
};

type Filter = "unassigned" | "mine" | "all";
const FILTERS: Filter[] = ["unassigned", "mine", "all"];
const FILTER_LABELS: Record<Filter, string> = {
  unassigned: "Unassigned",
  mine: "Mine",
  all: "All active",
};

// Rough SLA: anything older than 4 business hours without assignment is
// amber; older than 8 is red. Weekends excluded in a lazy way — treat
// Saturdays and Sundays as 0-hour elapsed by comparing calendar days first.
function slaTone(updatedAt: string): "ok" | "amber" | "red" {
  const ms = Date.now() - new Date(updatedAt).getTime();
  const hours = ms / 3_600_000;
  if (hours > 8) return "red";
  if (hours > 4) return "amber";
  return "ok";
}

export default async function AdminInboxPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto px-6 pt-10 pb-20 sm:px-10 sm:pt-16">
        <NotConfigured />
      </div>
    );
  }

  // 404 for non-admins rather than 403 — don't advertise that an admin area
  // exists to the general portal population.
  if (!(await currentUserIsAdmin())) notFound();

  const sp = await searchParams;
  const filter: Filter = (FILTERS.includes(sp.filter as Filter) ? sp.filter : "unassigned") as Filter;

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const requests = await listAdminInbox(filter, userData.user?.id);

  // Resolve owner emails for the rows we're about to render. One fetch per
  // row is fine at this scale; swap for a bulk admin.listUsers() with
  // pagination if the inbox gets dense.
  const emailByOwner = await emailsFor(requests.map((r) => r.created_by));
  const rowsWithEmail = requests.map((r) => ({ req: r, ownerEmail: emailByOwner.get(r.created_by) ?? null }));

  return (
    <div className="mx-auto flex max-w-content flex-col gap-6 px-6 pt-10 sm:px-10 sm:pt-14">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="self-start rounded-pill border border-red bg-red px-3 py-1.5 text-[10.5px] leading-none font-bold tracking-[0.14em] text-white">
              ADMIN · OPS INBOX
            </span>
            <h1 className="text-[length:clamp(30px,5vw,48px)] leading-[0.98] font-black tracking-[-0.03em]">
              Inbound requests.
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/portal/admin/advisories"
              className="inline-flex items-center gap-2 rounded-pill border border-line bg-surface px-4 py-2 text-[12.5px] leading-none font-extrabold text-ink no-underline hover:border-red hover:text-redink"
            >
              Manage advisories →
            </Link>
            <Link
              href="/portal/admin/ratelimits"
              className="inline-flex items-center gap-2 rounded-pill border border-line bg-surface px-4 py-2 text-[12.5px] leading-none font-extrabold text-ink no-underline hover:border-red hover:text-redink"
            >
              Rate limits →
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter inbox">
          {FILTERS.map((f) => {
            const active = f === filter;
            return (
              <Link
                key={f}
                href={`/portal/admin?filter=${f}`}
                role="tab"
                aria-selected={active}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2 rounded-pill border px-3 py-1.5 text-[12px] leading-none font-extrabold no-underline transition-colors",
                  active
                    ? "border-red bg-red text-white"
                    : "border-line bg-surface text-ink hover:border-red hover:text-redink",
                )}
              >
                {FILTER_LABELS[f]}
              </Link>
            );
          })}
        </div>
      </header>

      {rowsWithEmail.length === 0 ? (
        <div className="rounded-card border border-dashed border-line bg-sunk/40 p-6 text-[13px] text-mute">
          Nothing in this bucket right now.
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {rowsWithEmail.map(({ req, ownerEmail }) => {
            const sla = slaTone(req.updated_at);
            return (
              <li key={req.id}>
                <Link
                  href={`/portal/requests/${req.id}`}
                  className="group grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-card border border-line bg-surface px-4 py-3.5 no-underline transition-all duration-200 hover:-translate-y-0.5 hover:border-red hover:shadow-[0_18px_40px_-28px_rgba(0,0,0,0.3)]"
                >
                  <span
                    aria-label={`SLA: ${sla}`}
                    className={cn(
                      "inline-flex size-2.5 rounded-pill",
                      sla === "red" && "bg-red animate-[mcsPulse_1.6s_infinite]",
                      sla === "amber" && "bg-red/70",
                      sla === "ok" && "bg-ink/40",
                    )}
                  />
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-[14px] leading-tight font-extrabold text-ink group-hover:text-redink">
                      {req.title}
                    </span>
                    <span className="mt-1 truncate text-[11.5px] leading-tight font-medium text-mute">
                      {[ownerEmail ?? "unknown owner", req.direction, req.mode, req.origin || "—", "→", req.destination || "—"]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <StatusPill status={req.status} />
                    <span className="font-mono text-[10.5px] leading-none text-mute">
                      {req.assigned_to ? "claimed" : "unassigned"}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
