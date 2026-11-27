import Link from "next/link";
import { StatusPill } from "@/components/portal/requests/StatusPill";
import type { RequestRow } from "@/lib/data/requests";
import { Widget, WidgetEmpty } from "./Widget";

/**
 * Dashboard "Your activity" rail — now live. Shows the 5 most-recently-
 * updated requests for the current user, each clickable into the detail
 * page. If the user has no requests yet, we fall back to a friendly empty
 * state that doubles as the "ready to start one?" CTA.
 *
 * Demo mode is still honoured: when Supabase isn't configured the parent
 * page passes items=[] + demoMode=true and we render the explainer card.
 */
export function YourActivityWidget({
  items,
  demoMode,
}: {
  items: RequestRow[];
  demoMode: boolean;
}) {
  if (demoMode || items.length === 0) {
    return (
      <WidgetEmpty
        heading="Your activity"
        title={demoMode ? "Here's where your requests will show up." : "No requests yet — ready to start one?"}
        body={
          demoMode
            ? "Once sign-in is live, every cargo request you start from this portal appears here with its status, latest message, and a jump-to link."
            : "Draft once, we reply here, nothing gets lost in email. One click to start — we'll ask for the basics (route, mode, cargo) and build from there."
        }
        action={{ href: "/portal/requests", label: "Start a new request" }}
      />
    );
  }

  return (
    <Widget
      heading="Your activity"
      eyebrow="RECENT REQUESTS"
      link={{ href: "/portal/requests", label: "See all →" }}
    >
      <ul className="flex flex-col gap-2">
        {items.map((r) => (
          <li key={r.id}>
            <Link
              href={`/portal/requests/${r.id}`}
              className="group flex items-center justify-between gap-3 rounded-[12px] border border-transparent bg-sunk/50 px-3 py-2 no-underline transition-colors hover:border-red hover:bg-wash"
            >
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-[13px] leading-tight font-bold text-ink group-hover:text-redink">
                  {r.title}
                </span>
                <span className="mt-0.5 truncate text-[11px] leading-tight font-medium text-mute">
                  Updated {new Date(r.updated_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                </span>
              </div>
              <StatusPill status={r.status} />
            </Link>
          </li>
        ))}
      </ul>
    </Widget>
  );
}
