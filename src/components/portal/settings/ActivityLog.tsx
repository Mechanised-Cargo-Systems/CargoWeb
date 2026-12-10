import Link from "next/link";
import type { AuditLogRow } from "@/lib/data/audit";

/**
 * Tier 2 #26 — read-only "last N actions you took" for a user's own account.
 * `write_audit` currently only instruments the request lifecycle
 * (draft/submit/archive); the label map below is intentionally small and
 * will need a new entry whenever a caller starts auditing a new action.
 */

const ACTION_LABELS: Record<string, string> = {
  "request.drafted": "Saved a draft request",
  "request.submitted": "Submitted a request",
  "request.archived": "Archived a request",
};

function describe(row: AuditLogRow): string {
  return ACTION_LABELS[row.action] ?? humanize(row.action);
}

/** Fallback for any action string not yet in the label map above —
 *  "foo.bar_baz" → "Foo bar baz" — better than showing the raw code. */
function humanize(action: string): string {
  const words = action.replace(/[._]/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function linkFor(row: AuditLogRow): string | null {
  if (row.target_type === "request" && /^[0-9a-f-]{36}$/i.test(row.target_id)) {
    return `/portal/requests/${row.target_id}`;
  }
  return null;
}

function relativeTime(iso: string): string {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`;
  if (minutes < 43_200) return `${Math.floor(minutes / 1440)} d ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function ActivityLog({ entries }: { entries: AuditLogRow[] }) {
  if (entries.length === 0) {
    return (
      <p className="text-[13px] leading-[1.5] font-normal text-mute">
        No recorded activity yet — actions like submitting a request will show up here.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-1">
      {entries.map((row) => {
        const href = linkFor(row);
        const label = describe(row);
        return (
          <li
            key={row.id}
            className="flex items-center justify-between gap-3 border-b border-line py-2 text-[13px] last:border-b-0"
          >
            {href ? (
              <Link href={href} className="min-w-0 truncate font-semibold text-ink no-underline hover:text-redink hover:underline">
                {label}
              </Link>
            ) : (
              <span className="min-w-0 truncate font-semibold text-ink">{label}</span>
            )}
            <span className="shrink-0 font-medium text-mute">{relativeTime(row.created_at)}</span>
          </li>
        );
      })}
    </ul>
  );
}
