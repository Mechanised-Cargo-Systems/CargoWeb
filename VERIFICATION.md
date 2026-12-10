# Platform verification — 2026-12-10

An evidence-first check of (1) whether AUDIT.md, TIERS.md and PORTAL.md are
accurate and implemented to production standard, and (2) whether every route is
as efficient as it can be and every useful page has SEO. Each claim here was
checked against code, a command's output, or the rendered production build.
Nothing is taken from the docs on their word.

**Legend:** ✅ verified · ⚠️ partially true · ❌ false / not done · ⏳ owner action, can't be verified from the repo

---

## 0. Baseline evidence

| Check | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `npx eslint .` | exit 0 |
| `npx next build` | exit 0, **1 warning**: `src/lib/utils.ts:74` dynamic `path.join(process.cwd(), ...)` traces the whole project into the server bundle |
| Automated tests | **none** (no test files, no Playwright/Vitest config) |
| CI | **none** (no `.github/`) |
| Git state | `main` is **5 commits ahead of `origin/main`**, plus 21 modified and 2 untracked files |
| Vercel | The connected Vercel account has **no projects**, so the deployed commit and function region **can't be verified** from here |

**What the git state means:** the six nice-to-haves AUDIT.md marks closed on
2026-12-10 (N2, N3, N5, N10, N11, N13), the D1 FormField refactor and the
responsive fixes exist **only in the uncommitted working tree**. The docs
describe the working tree, not what's live on mechanisedcargo.com.

---

## Part A — Document verification

### A1. AUDIT.md

#### Must-fix (doc says "all closed")

| # | Status | Evidence |
|---|---|---|
| 1 Supabase Site URL / redirect list | ⏳ | Dashboard config; not checkable from code |
| 2 Upstash REST env | ⏳ / ✅ code | The import-time guard is in `ratelimit.ts:50-81` |
| 3 Verify migration ledger | ⏳ | No evidence recorded anywhere. The docs' pending list conflicts with `RUN_PENDING_IN_SQL_EDITOR.sql` (see below) |
| 4 Storage grants + INSERT `owner` policy | ⚠️ → 🔧 | Grants are done (`20261130000004`). The INSERT (and DELETE) policies used the deprecated `owner` column (`20261124000003_storage.sql:29`). **Chunk 1:** `20261210000002_storage_policies_owner_id.sql` replaces both. Written and tested locally; **not yet run on prod** |
| 5 Zero-admin check | ⏳ | No evidence recorded |
| 6 `write_audit` revoked from anon | ⚠️ | The migration exists (`20261201000001`), but **the docs list it as pending on prod**. If that list is current, the anon audit-forging hole is still open |
| 7 Consent salt soft-fail | ✅ | `src/app/actions/consent.ts:60-66, 153-162` |
| 8 Mailtrap sandbox gating | ✅ | `src/lib/email.ts:41-53` |

**Pending-migration conflict:** AUDIT and PORTAL list `20261130000002/03/04` and
`20261201000001/02/03/04` as pending. The untracked
`supabase/migrations/RUN_PENDING_IN_SQL_EDITOR.sql` says only **one**
(`20261201000004`) is pending. **Neither list includes
`20261201000005_narrow_default_privileges.sql`.** Run
`select version from supabase_migrations.schema_migrations order by version` on
prod to settle it.

#### Should-fix

| # | Status | Evidence / gap |
|---|---|---|
| 1 Client Sentry + boundaries | ✅ | `instrumentation-client.ts`, `error.tsx:18-20`, `global-error.tsx:14-16`. Source maps are still open, as the doc says |
| 2 Capture swallowed errors | ⚠️ | `captureConsoleIntegration` is on in all 3 runtimes. But `reportError` is used at only ~9 call sites, and ~85 bare `console.error` remain. The `observability.ts` header ("every swallow point routes through here") is untrue. Coverage still exists through console capture, but `reportError` then **double-reports** (console capture + `captureException`) |
| 3 Notifications realtime | ✅ | `20261201000002` |
| 4 `after()` fan-out | ✅ | `requests/[id]/actions.ts:261`, `admin/actions.ts:54` |
| 5 React `cache()` getUser | ⚠️ | `getCachedUser` is used in only 3 places (the `(app)` layout, dashboard, request detail). **Raw `auth.getUser()` remains** in `admin/page.tsx:56`, `documents/page.tsx:29`, `settings/page.tsx:35`, `reset-password/page.tsx:34` and `lib/data/requests.ts:76` |
| 6 Rate-limit retry cap + timeout | ✅ | `ratelimit.ts:61, 130-133` |
| 7 Middleware matcher/try-catch/cookies | ✅ | `middleware.ts` matcher, `lib/supabase/middleware.ts:24-87` |
| 8 `getPosts` no-throw | ✅ | `utils.ts:30-32` |
| 9 Narrow default privileges | ⚠️ | Tables are narrowed (`…05`). Routines and sequences keep `ALL` from `…01`. The CI RLS assertion isn't done (the doc admits this) |
| 10 `emailFor` N+1 | ⚠️ | Now deduped ids on one client, but still one GoTrue call per distinct owner. Acceptable at pilot scale |
| 11 Callback error params | ✅ | `portal/auth/callback/route.ts:36-48` |
| 12 Fetch dedup / markets parallel / AIS early-exit | ✅ | `data/fetchJson.ts`, `markets.ts:44-47`, `vessels.ts:170-176` |
| 13 CSP | ⏳ | The report endpoint exists. Enforcing and dropping `unsafe-eval` are still to do |

#### Nice-to-have

N1 ✅ · N2 ✅ (uncommitted) · N3 ✅ (uncommitted) · N4 ✅ · N5 ✅ (uncommitted) ·
N6 ✅ documented · N7 ✅ · N8 ✅ (but the `data/advisories.ts` header still says
"lets everyone see published rows") · N9 ✅ · N10 ✅ (uncommitted) · N11 ✅
(uncommitted) · N12 ✅ · N13 ✅ (uncommitted) · N14 ⚠️ (`updatePassword` makes an
unguarded `createClient()`+`getUser()`; minor) · N16 ⚠️ (server and edge scrub
correctly; **the client `beforeSend` doesn't narrow URLs or scrub breadcrumbs**) ·
N15, N17 ⏳

#### Statements in the "Overall verdict" that are inaccurate

- "**every `as unknown as` cleaned up**": ❌ four remain: `consent.ts:171`,
  `admin/actions.ts:17`, `settings/actions.ts:142`, `NewRequestForm.tsx:315`.
- "**All must-fix items are closed**": ❌ #4's policy half is open, #6 is pending
  on prod by the docs' own list, and #3/#5 have no recorded evidence.
- "**The codebase has no known code-level issues left**": ❌ see Part C.

### A2. TIERS.md

| Area | Status | Notes |
|---|---|---|
| Tier 1 items 6–17 | ✅ all 12 | Line references have drifted slightly (`BriefEditor.tsx:69` → `:50/:71`, `DocumentsPanel.tsx:64` → `:65`) |
| Tier 2 #20/27, #23, #24, #26 | ✅ | #26's viewer exists, but **audit coverage is thin** (see C-S4) |
| `CONSENT_AUDIT_SALT` "Production throws at boot" | ❌ stale | Now soft-fails with a typed error (must-fix #7) |
| Cosmetic pass: SecuritySection / ActivityLog | ✅ | In the uncommitted diff |
| D1 "7 forms migrated" | ❌ | **6** files import `FormField`. **18 inline field-class copies and 13 label-class copies remain across 11 files** (portal: `admin/ratelimits/page.tsx`, `AdvisoryRowActions`, `BriefEditor`, `DangerZone`, `AdminControls`, `calculators.tsx`; public: `QuoteEstimator`, `QuoteWizard`, `DocumentChecklistPanel`, `PreferenceCenter`, `ProcessSteps`, `UserMenu`) |
| Tier 3 / Tier 4 "untouched" | ✅ | No routes or code found for any of them |

### A3. PORTAL.md

**Verified ✅:** 10 tools registered · `pdf-lib`, `jspdf` and `mapbox-gl` lazy-loaded ·
realtime channels filtered server-side (`user_id=eq.`, `request_id=eq.`) · terms
gate on submit · data export · delete account · admin routes `notFound()` for
non-admins · RLS enabled on all 10 tables · every env var used in code is
present in `.env.example`.

**Stale or false:**

| Claim | Reality |
|---|---|
| Stack: react-hook-form, @hookform/resolvers, date-fns, date-fns-tz | Not installed (removed in Chunk 8) |
| Stack: TipTap 2 + link extension | TipTap **3.35**; Link comes from StarterKit |
| Stack: `file-type` MIME sniffing for uploads | **Not installed.** Uploads trust the browser-supplied `file.type` (`requests/[id]/actions.ts:51`) |
| "Apply the SQL migrations" (4 files, magic-link promotion step) | There are **16** migrations. A fresh environment set up from this section gets a broken database |
| Environment setup (4 services) | Omits Mailtrap, Mapbox, Sinay, Cloudmersive and `CONSENT_AUDIT_SALT` (`.env.example` is complete) |
| MVP: "Branded PDFs: … **request summaries**" | ❌ No request PDF exists. `downloadPdf` has only 3 callers (QuoteEstimator, QuoteWizard, DocumentChecklistPanel). TIERS #43 lists it as unstarted |
| MVP: "Public marketing site production-ready" | ⚠️ The hero photo is a placeholder (SEO2) and every page is uncacheable (B1) |
| Invariant: "Status transitions past `submitted` are admin-only — enforced in RLS" | ❌ See C-S1. 🔧 Chunk 1 enforces it with a policy plus a trigger; true on prod only once `20261210000001` is run |
| Tier 2: "throws at startup if `CONSENT_AUDIT_SALT` missing" | Stale |
| Tier 2 "Not started": session rotation, audit-log viewer | Partly shipped. Global sign-out exists (no per-session list or revoke). A user-only viewer exists (no admin viewer) |
| Status: "deployed … all production bugs fixed" | 5 commits unpushed plus an uncommitted sweep |
| Privacy policy | `src/app/privacy/page.tsx:79` still says "email delivery of **magic links**". This is user-facing legal copy describing an auth flow that no longer exists |

---

## Part B — Performance, route by route

### Measured initial client JS (from build manifests, gzip -9)

| Route group | gzip | raw |
|---|---|---|
| Public pages (`/privacy`, `/terms`, `/solutions/[slug]`, 404) | 275 KB | 890 KB |
| Other public pages | 276–288 KB | 893–935 KB |
| Portal shell pages (dashboard, requests, admin, documents…) | 362–366 KB | 1.21 MB |
| `/portal/tools` | 376 KB | 1.26 MB |
| `/portal/requests/[id]`, advisory new/edit (TipTap) | 488–491 KB | 1.61 MB |

Local warm TTFB on the prod build is 13–16 ms. Server render is cheap; the costs
are caching and bytes shipped.

### Findings

**B1 — High — every route in the app is dynamic, so nothing is CDN-cached.**
`ConsentMount` and `AnalyticsGate` are server components in the root layout that
call `cookies()` (`src/lib/consent-server.ts:23`). The build marks all 41 routes
`ƒ`, and the running build returns
`Cache-Control: private, no-cache, no-store` on all 12 public pages checked.
Every marketing visit is a full function invocation in the function region
(cold starts, transatlantic latency for Tanzanian users).
*Fix:* read the consent cookie on the client. `ConsentShell` reads
`document.cookie` on mount; the banner is a fixed overlay, so it causes no CLS.
`AnalyticsGate` becomes a client component that renders `<Analytics/>` only once
consent is read, so there's still no request before consent. **Also delete
`revalidatePath("/", "layout")` at `consent.ts:254`**: once pages are static, it
would purge the whole site on every visitor's consent click. Add
`generateStaticParams` to `solutions/[slug]`. Expected result: public pages
prerendered (`○`/SSG).

**B2 — High — Session Replay (rrweb) ships to every visitor.**
`instrumentation-client.ts:43` references `Sentry.replayIntegration` at module
level, so the 582 KB raw / 184 KB gzip shared chunk contains rrweb on every
route, even though Replay is only enabled with analytics consent.
*Fix:* `Sentry.lazyLoadIntegration("replayIntegration")`, or a dynamic
`import()` plus `Sentry.addIntegration`, only when consent is true.
*Estimated saving:* about 50 KB gzip per route. The unminified `@sentry/replay`
package measures about 68 KB gzip; this is an estimate, so re-measure after the
change.

**B3 — Medium — TipTap loads eagerly on request detail and the advisory editors (+125 KB gzip).**
*Fix:* `next/dynamic` for `BriefEditor`, `MessageComposer` and `AdvisoryForm`,
reusing their existing skeletons as the loading state.

**B4 — Medium — extra GoTrue round-trips per portal navigation.**
Middleware `getUser()`, then the layout (cached), then **raw** `getUser()` in the 5
places listed under should-fix #5. Switch them to `getCachedUser()`. If the
Supabase project uses asymmetric JWT signing keys, `auth.getClaims()` in
middleware verifies locally with no network call.

**B5 — Medium — unbounded queries.**
`listRequests`, `listAdminInbox` and `countsByBucket` use `select("*")` with no limit or
range. For admins, RLS scope is the whole table. Add `.range()` pagination and
select only the list columns (skip `cargo_summary` HTML).

**B6 — Medium — the build warning: whole-project server tracing.**
`utils.ts:74` builds the path dynamically, so all of `src/` and `public/` is
copied into every server function. *Fix:* a statically scoped base, e.g.
`path.join(process.cwd(), "src", "content", folder)`.

**B7 — Medium — the OG image is never cached.**
`/api/og` returns `cache-control: public, max-age=0, must-revalidate`, so Satori
renders a PNG on every crawler hit. *Fix:* set
`public, max-age=31536000, immutable` (the output is fully determined by the
query string), or move to the `opengraph-image.tsx` convention, which generates
at build time.

**B8 — Low (verify) — function region.**
Supabase is in eu-west-2 (London). Vercel's default region is iad1
(Washington DC). If the region was never set to `lhr1`, every DB query from a
portal page crosses the Atlantic. Not verifiable here (see §0).

**B9 — Low —** `/portal/tools` bundles all 10 calculators up front (+14 KB);
lazy-load the dialog content.

**B10 — Low —** `ratelimit.ts:132` never clears its timeout timer.

**Already good:** images go through `next/image` with AVIF/WebP, and there's no
raw `<img>` · map/PDF libraries are lazy · each dashboard widget has its own
Suspense boundary · AIS cached 5 min with early exit · 5 s timeouts on every
external fetch · legacy URLs 308-redirect.

---

## Part C — Correctness and security issues not in any doc

**S1 — High — RLS doesn't enforce the request status invariant.**
- `requests_insert_self` (`20261124000002_rls.sql`) only checks
  `created_by = auth.uid()`. With the public anon key and their own JWT, a member
  can insert a request directly through PostgREST with `status='completed'` or
  `'quoted'` and any `assigned_to`.
- `requests_owner_update` checks only ownership on the old row, and only the
  *resulting* status. An owner can move a `quoted`, `in_transit` or `completed`
  request back to `draft`/`submitted`/`archived`, and can rewrite `assigned_to` or
  `organization_id`.

*Fix:* a migration that tightens the INSERT check (status in draft/submitted,
`assigned_to` and `organization_id` null), plus a `BEFORE UPDATE` trigger that,
for non-admins, enforces the allowed transitions (`draft→submitted`,
`draft|submitted→archived`) and blocks changes to admin-owned columns.

*Status — Chunk 1 (code done, not yet run on prod):*
`supabase/migrations/20261210000001_enforce_request_integrity.sql`.
- The insert policy now requires `draft`/`submitted`, with `assigned_to` and
  `organization_id` null, for non-admins.
- The `enforce_request_member_rules` trigger allows owners only
  `draft→submitted` and `open→archived` (not from archived or completed). It
  also blocks changes to `id`, `created_by`, `assigned_to`, `organization_id`
  and `created_at`, locks the request details once submitted, and server-stamps
  timestamps on insert.
- Admins, the service role and the SQL editor are unaffected.
- **Evidence:** a local Postgres run (PGlite with a Supabase auth/storage shim)
  of 41 cases as member, other member and admin. Before the migration, 17 cases
  broke the rules: forged insert status/assignee/org, status regressions,
  owner self-assign, un-archive, created_at and title rewrites. After it, 41/41
  behave as intended, and re-running the migration is a no-op.

**S2 — Medium — silent false success on RLS-filtered writes.**
Supabase returns no error when RLS filters an UPDATE or DELETE to zero rows.
`deleteDocument`, `updateBrief`, `submitDraft` and `archiveRequest` then report
success. `submitDraft` and `archiveRequest` also write an audit row even when
nothing changed. `submitDraft` doesn't check the request is still `draft`. The
inline wrapper in `requests/[id]/page.tsx:167-173` discards the action's
`ActionResult`, so failures never reach the UI.
*Fix:* `.select("id")` and check the row count; `.eq("status", "draft")` in
`submitDraft`; surface results to the UI.

*Status — Chunk 1 (done in code):*
- All four actions return the changed rows and fail on zero. `submitDraft`
  requires `status = 'draft'` and now applies the same Terms gate as
  `createRequest` (it was skippable via save-draft-then-submit).
  `archiveRequest` excludes archived/completed. Ids are validated as UUIDs.
  Audit rows are written only after a real change.
- `deleteDocument` uses `DELETE … RETURNING storage_path`, which saves a round
  trip. It reports an orphaned storage object to Sentry; Storage also returns
  success with an empty list when RLS filters a remove.
- `updateBrief` now runs the brief HTML through `sanitizeAdvisoryHtml`. Before,
  the brief was the only rich text stored unsanitized.
- The inline server-action wrapper is replaced by `RequestOwnerActions`, which
  shows errors as toasts, asks before archiving (owners can't un-archive) and
  is shown only to the request's owner.
- The brief editor is read-only once the database would refuse the save (owner
  on a request past `submitted`). Before, users could type, hit Save and get an
  error.

*Found while doing this:* `postMessage` bumped `requests.updated_at` with the
poster's own client. `requests_owner_update` rejects that once a request is past
`submitted`, and the error was ignored. So a client replying to a quote never
moved their request up the admin inbox. This is now a `SECURITY DEFINER`
trigger on `messages` in the same migration (test M0/M1), and the app-side bump
is removed. **Run `20261210000001` before deploying this code**, or message
bumps stop entirely until it runs.

**S3 — Medium — `deleteMyAccount` ordering and data loss.**
Storage is purged *before* the DB deletes (`settings/actions.ts:296-319`). A
later failure leaves document rows pointing at deleted files. For an **admin**
account, step 4 deletes their messages and uploads on *customer* requests, so
customers lose staff replies and documents.
*Fix:* delete DB rows first and purge storage last. Decide whether
staff-authored content should be reassigned or anonymised rather than deleted.
That needs a schema change from `restrict` to a nullable `set null`.

**S4 — Medium — the audit trail barely records anything.**
`write_audit` is only called for `request.drafted/submitted/archived`. Admin
status changes, claims and unassigns, uploads and deletes, email changes,
account deletion and advisory CRUD are **not audited**.

**S5 — Low —** the storage INSERT policy still uses the deprecated `owner` column
(must-fix #4, policy half).
*Status — Chunk 1 (code done, not yet run on prod):*
`20261210000002_storage_policies_owner_id.sql` moves the INSERT and DELETE
policies to `coalesce(owner_id, owner::text) = auth.uid()::text`. Files
uploaded before `owner_id` existed stay deletable. Uploads where Supabase sets
only `owner_id` now work; under the old policy they were refused, and deletes
silently hit zero rows (tests S4 and S7).

**S6 — Low —** client Sentry `beforeSend` keeps full URLs (query strings such as
reset or confirmation params) and breadcrumbs when analytics consent is absent.
The server and edge configs strip both.

**S7 — Low —** `reportError` plus `captureConsoleIntegration` produces two Sentry
events per reported error, which wastes quota and splits grouping.

**S8 — Low —** the download route's sign-in bounce
(`api/portal/documents/[id]/download/route.ts:43`) sets
`next=/api/portal/...`. `signIn` rejects anything not starting with `/portal`, so
the user lands on the dashboard instead of their file.

**S9 — Low —** the callback sets `success.pathname = next` (`callback/route.ts:98-99`).
Middleware passes `pathname + search`, so a `?query` gets encoded as `%3F` and the
deep link 404s.

**S10 — Low —** `uploadDocument` doesn't validate `requestId` as a UUID (RLS's
`::uuid` cast saves it). It puts the client-supplied `stamp` into the storage
path, and its `performance.now()` fallback can collide. Use `crypto.randomUUID()`.

**S11 — Low —** `/api/csp-report` is unauthenticated, has no body-size cap and no
rate limit, which makes it a log-flooding vector.

**S12 — Low —** `sanitize.ts` allows `target` on links without forcing
`rel="noopener noreferrer"`.

**S13 — Low —** "Your Activity", the "Your Pending" chip and My Requests rely on
RLS alone, so **admins see every customer's requests there**. `savedLocations`
already works around this (`requests.ts:70-72`); the others don't.

**S14 — Low —** Next 16 renamed `middleware.ts` to `proxy.ts`. The old name still
works but is deprecated.

---

## Part D — SEO

**Verified on the rendered production build (all 12 public routes):** unique
templated `<title>`, meta description, absolute canonical, exactly one `<h1>`,
OG and Twitter `summary_large_image` tags with page-specific images · 404 is
`noindex` · every `/portal/(app)` page is `noindex` · sitemap has the 10 static
and 4 service URLs · robots.txt references the sitemap · JSON-LD: Organization +
WebSite on every page, FAQPage on `/`, Service + BreadcrumbList on each
`/solutions/[slug]`.

**SEO1 — High — robots.txt blocks the share images.**
`Disallow: /api/` covers `/api/og`, which is every page's `og:image`. X's and
LinkedIn's crawlers honour robots.txt, so link previews there are likely to
show no image. *Fix:* add `allow: "/api/og"`, or use `opengraph-image.tsx`.

**SEO2 — High (content) — the homepage hero is a placeholder.**
`src/components/home/Hero.tsx:39-46` renders an empty striped panel captioned
"PHOTO · Dar es Salaam port · grayscale" and a "MSKU 123456 7 · In transit ·
sample" card. This is the largest above-the-fold element on the most-visited
page. It needs a real photo from you; once supplied, serve it with
`next/image` and `priority`.

**SEO3 — Medium —** B1: no CDN caching hurts TTFB/LCP, which feed Core Web
Vitals.

**SEO4 — Medium — Organization schema accuracy.**
`sameAs` points to `https://www.wf-group.com/`, a different organisation. It
should list your own profiles (LinkedIn, Google Business Profile, Facebook).
Add `telephone`, `streetAddress` and `geo`. Consider a `LocalBusiness` node for
local search.

**SEO5 — Low —** no page-level structured data on `/contact` (ContactPage +
contactPoint), `/company` (AboutPage), `/solutions` (ItemList + breadcrumb) or
`/network`.

**SEO6 — Low —** `og:locale` is dropped on every page that uses `buildMetadata`,
because the page `openGraph` replaces the root one. Add `locale` to
`buildMetadata`.

**SEO7 — Low —** `/portal` emits `index, follow` and a canonical, while
robots.txt disallows `/portal`. Pick one: allow crawling and keep it
indexable, or mark it `noindex`.

**SEO8 — Low —** sitemap `lastmod` is the build time for every static page.
The logo and manifest icon are SVG only; add a 512 px PNG and an
`apple-icon`.

---

## Recommended order of work (modular chunks)

| Chunk | Scope | Items |
|---|---|---|
| 1. DB integrity — 🔧 code done; run the 2 migrations on prod | One migration + small action changes | S1, S2, S5 |
| 2. Cacheable marketing site | Client-side consent read, drop `revalidatePath`, OG cache, robots | B1, B6, B7, SEO1, SEO6, SEO7 |
| 3. Bundle weight | Lazy Replay, lazy TipTap, lazy calculators | B2, B3, B9 |
| 4. Portal data path | `getCachedUser` everywhere, pagination, admin scoping | B4, B5, S13 |
| 5. Audit trail + account deletion | Instrument admin/doc/settings events; reorder deletion | S3, S4 |
| 6. Small fixes | Sentry client scrub + dedupe, redirects, upload path, CSP endpoint, sanitize rel, proxy rename | S6–S12, S14, B10 |
| 7. Docs + release hygiene | Reconcile Part A, commit and push, confirm the migration ledger | A1–A3 |

**Owner actions (only you can do these):** hero photo · confirm the Vercel
function region (`lhr1`) · run the pending migrations and record the ledger
output · run the zero-admin query · real Organization profiles for `sameAs` ·
CSP enforcement after reviewing the reports · Playwright E2E and an a11y pass
remain the largest test gaps.
