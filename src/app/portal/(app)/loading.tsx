/**
 * Instant navigation skeleton for every authenticated portal route.
 *
 * Without a loading.tsx, clicking a nav item left the content area frozen on
 * the previous page until the next server component finished — the portal
 * "felt iffy / not instant". This renders immediately inside the existing
 * shell (nav stays put) the moment a navigation starts, then swaps to the real
 * page when it's ready. A single file at the (app) group level covers dashboard,
 * requests, documents, settings, admin, tools and advisories.
 */
export default function PortalLoading() {
  return (
    <div
      className="mx-auto flex max-w-content flex-col gap-6 px-6 pt-10 sm:px-10 sm:pt-14"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="flex flex-col gap-2.5">
        <div className="h-4 w-28 animate-pulse rounded-pill bg-sunk" />
        <div className="h-9 w-64 max-w-full animate-pulse rounded-card-sm bg-sunk" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 min-[960px]:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-5">
            <div className="h-3 w-24 animate-pulse rounded-pill bg-sunk" />
            <div className="h-7 w-32 animate-pulse rounded-card-sm bg-sunk" />
            <div className="h-3 w-full animate-pulse rounded-pill bg-sunk" />
            <div className="h-3 w-2/3 animate-pulse rounded-pill bg-sunk" />
          </div>
        ))}
      </div>

      <span className="sr-only">Loading…</span>
    </div>
  );
}
