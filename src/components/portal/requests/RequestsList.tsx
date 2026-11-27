import Link from "next/link";
import { StatusPill } from "./StatusPill";
import type { RequestRow } from "@/lib/data/requests";

/**
 * Compact requests list — one row per request, tap/click to open the detail
 * page. Server component; receives pre-filtered rows from the parent page.
 */
export function RequestsList({ requests }: { requests: RequestRow[] }) {
  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-card border border-dashed border-line bg-sunk/40 p-6 text-left">
        <span className="rounded-pill bg-wash px-2.5 py-1 text-[10.5px] font-bold text-redink">
          NOTHING HERE YET
        </span>
        <p className="text-[14px] leading-[1.5] font-semibold text-ink">No requests in this bucket.</p>
        <p className="max-w-[420px] text-[12.5px] leading-[1.5] font-normal text-mute">
          Try a different filter above, or start a new request and the first entry will land here.
        </p>
        <Link
          href="/portal/requests/new"
          className="mt-1 cursor-pointer text-[12.5px] leading-none font-bold text-redink underline underline-offset-[3px]"
        >
          Start a new request →
        </Link>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {requests.map((r) => (
        <li key={r.id}>
          <Link
            href={`/portal/requests/${r.id}`}
            className="group flex items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-3.5 no-underline transition-all duration-200 hover:-translate-y-0.5 hover:border-red hover:shadow-[0_18px_40px_-28px_rgba(0,0,0,0.3)]"
          >
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-[14px] leading-tight font-extrabold text-ink group-hover:text-redink">
                {r.title}
              </span>
              <span className="mt-1 truncate text-[11.5px] leading-tight font-medium text-mute">
                {[r.direction, r.mode, r.origin || "—", "→", r.destination || "—"].filter(Boolean).join(" · ")}
              </span>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <StatusPill status={r.status} />
              <span className="font-mono text-[10.5px] leading-none text-mute">
                {formatShortDate(r.updated_at)}
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** "12 Nov" style short date — compact enough for the row's right rail. */
function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  } catch {
    return iso.slice(0, 10);
  }
}
