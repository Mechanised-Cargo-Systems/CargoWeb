import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { PortalPillNav } from "@/components/portal/PortalPillNav";
import { NotificationBell, type NotificationItem } from "@/components/portal/NotificationBell";
import { UserMenu } from "@/components/portal/UserMenu";
import { CommandPalette } from "@/components/portal/CommandPalette";
import { listNotifications } from "@/lib/data/notifications";

/**
 * Authenticated portal shell. Nested inside src/app/portal/layout.tsx (which
 * supplies the minimal top-bar), so every page under the `(app)` route group
 * gets the bottom-pill nav + aux pill + ⌘K palette with zero duplication.
 *
 * Auth is enforced three ways in series (deliberate defence in depth):
 *   1. Root middleware bounces unauthenticated requests to /portal with ?next=.
 *   2. This server layout re-reads the user; redirects if somehow missing.
 *   3. Each table has RLS, so even a bypassed layout check can't leak data.
 *
 * Pre-provisioning: when the Supabase env vars aren't set yet we deliberately
 * render the shell with a demo email + a visible banner, so the portal's
 * chrome can be previewed before the backend is live. As soon as the env
 * vars land, this branch never executes.
 */
export default async function AuthedPortalLayout({ children }: { children: React.ReactNode }) {
  let userEmail = "demo@mechanisedcargo.com";
  let userId = "";
  let demoMode = true;
  let initialNotifications: NotificationItem[] = [];

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      redirect("/portal");
    }
    userEmail = data.user.email ?? "unknown";
    userId = data.user.id;
    demoMode = false;
    // Pre-fetch notifications server-side so the bell renders with real
    // unread count on first paint; Realtime takes over for live updates.
    const rows = await listNotifications(20);
    initialNotifications = rows.map((r) => ({
      id: r.id,
      kind: r.kind,
      title: r.title,
      body: r.body,
      request_id: r.request_id,
      read_at: r.read_at,
      created_at: r.created_at,
    }));
  }

  return (
    <>
      {demoMode && (
        <div className="mx-auto mt-4 flex max-w-content items-center gap-3 rounded-pill border border-line bg-wash px-4 py-2 text-[12px] leading-none font-semibold text-redink sm:mx-10">
          <span aria-hidden="true">●</span>
          <span>
            Portal preview — Supabase isn&apos;t configured yet, so this shell renders with a demo user.
            Real sign-in activates as soon as the env vars land.
          </span>
        </div>
      )}

      {/* Main content: padded bottom to clear the floating nav pill, which is
          fixed and sits ~70-90px above the viewport edge. */}
      <div className="flex-1 pb-[140px] sm:pb-[120px]">{children}</div>

      {/* Bottom-centered floating pill nav — the portal's defining chrome.
          The aux pill (notification bell + user menu + ⌘K trigger) floats
          alongside so every portal action is reachable from the same line. */}
      <PortalPillNav>
        <div className="pointer-events-auto flex items-center gap-2 rounded-pill border border-line bg-navbg p-1.5 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.35)] backdrop-blur-xl">
          <CommandPalette />
          <NotificationBell initial={initialNotifications} currentUserId={userId} />
          <UserMenu email={userEmail} />
        </div>
      </PortalPillNav>
    </>
  );
}
