# Client portal — build log

Single source of truth for the portal build. Each chunk updates this file so a
fresh session can pick up without re-deriving context.

## Status

- **Current phase:** Tier 2 — Production readiness (most code shipped; see AUDIT.md "Progress log" for the authoritative status + commit map)
- **Live status (2026-12-01):** deployed on mechanisedcargo.com. Both production bugs fixed (upload/admin Oops = jsdom sanitizer swap `d187f5b2`; confirmation-email localhost = Supabase Auth config). Four pillars hardened: Sentry everywhere, throw-safe `requireUser`/`requireAdmin` on every action, instant-nav loading + optimistic/realtime messaging, advisories gating + CSP report collection.
- **Last verified build:** build + lint clean after every batch (2026-12-01)
- **Migrations:** base 7 applied. **Pending on prod:** `20261130000002/03/04`, `20261201000001/02/03/04` (notifications- + messages-realtime are required for the live bell + thread).
- **Per-tier progress:** see "Tier status" section below and AUDIT.md

## Design decisions (locked for the portal)

- **Design language:** matches the public site exactly — same tokens, same
  components, same type scale. The portal is a subset of the kit, not a reskin.
- **Nav pattern:** a floating hovering pill nav mirroring the public site's,
  but **centered at the bottom** of the viewport instead of the top. All layouts
  are built around this bottom-pill core. Chunk 3 implements it.
- **Visual direction:** ultra-modernist. Inspiration for widgets, cards, and
  interactive elements → React Bits (https://reactbits.dev) components, adapted
  to our tokens. Applied in Chunks 4-8.
- **Dark & light modes:** every portal surface must work in both; no exceptions.

## Stack (locked)

| Concern | Pick |
|---|---|
| Framework | Next.js 16.4.6, React 19.1, TS 5 |
| Auth + DB + Storage + Realtime | Supabase (eu-west-2 London region) |
| Auth flow | Supabase Auth, email + password with one-time email confirmation on signup (SMTP via Mailtrap) |
| Transactional email | Mailtrap (replaced Resend 2026-11-24) |
| Forms | react-hook-form + zod + @hookform/resolvers |
| Editor | TipTap 2 (starter-kit + link + placeholder) |
| Dates | date-fns + date-fns-tz |
| Command palette | cmdk |
| Rate limiting | Upstash Redis + @upstash/ratelimit |
| MIME sniffing | file-type (for uploads) |

## Environment setup (you do this)

Required env vars live in `.env.example`. Before the next chunk runs end-to-end
in-browser, these need values in `.env.local`:

1. **Supabase project** at https://supabase.com (region `eu-west-2`). From the
   Settings → API page, copy:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
2. **Upstash Redis** at https://upstash.com (same region). Copy:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
3. **AIS Stream** at https://aisstream.io. Free API key:
   - `AISSTREAM_API_KEY`
4. **Sentry** (optional) at https://sentry.io:
   - `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_DSN`

## Apply the SQL migrations

Once the Supabase project exists, run the four SQL files in order via the
Supabase SQL Editor (or `npx supabase db push` if the CLI is linked):

```
supabase/migrations/20261124000001_schema.sql
supabase/migrations/20261124000002_rls.sql
supabase/migrations/20261124000003_storage.sql
supabase/migrations/20261124000004_seed_admin.sql   # edit admin email first
```

After the first magic-link sign-in with the admin email, edit the last file
to that email and re-run it to promote that user.

## Chunk ledger

### Chunk 1 — Foundation (✅ shipped)

**Shipped:**
- Dependencies installed (14 packages, 0 vulnerabilities).
- `src/lib/supabase/{client,server,middleware,types}.ts` — browser, server,
  and middleware Supabase client factories + hand-authored DB types.
- `middleware.ts` at the project root — refreshes the session cookie on
  every portal request and enforces the auth gate.
- `supabase/migrations/2026112400000{1-4}_*.sql` — full schema, RLS, storage
  bucket + policies, admin-seed stub.
- `.env.example` updated with every Chunk-1 variable.
- This `PORTAL.md`.

**Key safety invariants now in place:**
- Every portal table has RLS enabled. A missing policy = unreachable row.
- Users can only promote themselves via an admin-only path (service-role
  client in server-only code).
- Status transitions past `submitted` are admin-only — enforced in RLS,
  not just application code.
- Documents table + Storage bucket share one `is_request_member()` helper,
  so file access and metadata access can never diverge.
- `audit_log` is append-only from the app — the only write path is the
  `write_audit()` SECURITY DEFINER function.
- Request/document file size capped at 25 MB per file at the schema level.

**Deferred to later chunks (intentional):**
- Virus scanning on uploads (ClamAV / VirusTotal) → v1.
- Vessel schedule integration → Chunk 5 (AIS Stream).
- `supabase gen types` auto-generated DB types → whenever the CLI is linked;
  hand-authored types in the meantime.

### Chunk 2 — Auth flow (✅ shipped)

**Shipped:**
- `/portal/page.tsx` replaced — now a real sign-in landing with hero + three
  value tiles + magic-link form card. The old coming-soon copy is gone.
- `src/components/portal/MagicLinkForm.tsx` — client component handling the
  idle / sending / sent / error states. "Check your inbox" screen with a
  "Use a different email" secondary action and a mailto fallback.
- `src/app/portal/actions.ts` — `sendMagicLink` (Zod-validated, rate-limited
  per email AND per IP, best-effort courtesy email via Resend) and `signOut`.
  Returns a typed `ActionResult<T>` union — no thrown errors cross the
  action/UI boundary.
- `src/app/portal/auth/callback/route.ts` — handles both PKCE (`code`) and
  email-OTP (`token_hash`+`type`) flows; validates the `next` param stays
  under `/portal`; bounces to `/portal?error=...` on failure instead of
  stranding the user.
- `src/app/portal/layout.tsx` — portal-section shell with minimal top bar
  (logo back to site, theme toggle). The authenticated bottom-pill nav
  comes in Chunk 3.
- `src/lib/ratelimit.ts` — Upstash factory with graceful missing-env
  fallback (allows + warns in dev, errors loudly in prod).
- `src/app/portal/dashboard/page.tsx` — placeholder that reads the real user
  and renders a Sign-out button, so Chunk 2 can be verified end-to-end.
- Public `Nav` and `Footer` now return `null` for `/portal/*`, giving the
  portal full control over its chrome.

**Safety invariants added:**
- Open-redirect protection on both `sendMagicLink` and the callback — any
  `next` that doesn't start with `/portal` is replaced with `/portal/dashboard`.
- Dual rate-limit (per email + per IP) so neither axis alone can be used
  to lock a user out or spam an inbox.
- Dashboard route defensively re-reads the user on the server even though
  middleware already gated it — two locks are better than one.
- Server actions return typed `ActionResult`; throws are the exception, not
  the UI's control flow.
- Sign-in page carries `robots: { index, follow }`; dashboard carries
  `robots: { index: false, follow: false }` (private area).
- **Half-provisioned environment is a first-class state:** middleware,
  server client, pages, and server actions all check `isSupabaseConfigured()`
  and render a branded "Portal · Setting up" screen (`NotConfigured`
  component) instead of 500-ing. Verified live before env vars were in place.

**Supabase dashboard setup required (one-time, outside the code):**
- Auth → URL Configuration → add `https://mechanisedcargo.com/portal/auth/callback`
  (and the dev equivalent) to the allowed redirect URLs.
- Auth → Email Templates → **Magic Link** template: replace the default
  Supabase branding with the MCS brand copy (keep the `{{ .ConfirmationURL }}`
  token). Use the courtesy copy format the existing `/contact` emails use.
- Auth → Email → **Enable Custom SMTP** and point it at Resend's SMTP creds,
  with the sender set to `MAIL_FROM` from `.env.local`. This replaces
  Supabase's shared sandbox sender and prevents deliverability issues.
- Auth → Providers → Email → set **OTP expiry** to 600 seconds (10 min) to
  match the "link expires in 10 minutes" copy shown to the user.

**Verification exit criteria met:**
- Build + lint clean on Chunk 2.
- Unauthenticated hit to `/portal/dashboard` redirects to `/portal?next=...`.
- Authenticated hit to `/portal` redirects straight to `/portal/dashboard`.
- Server/client type-check passes with `supabase-js` types.
- (Live magic-link round-trip verifies only after env vars are in place and
  Supabase email template is wired — this is the "Supabase dashboard setup"
  step above.)

### Chunk 3 — Portal shell (✅ shipped)

**Shipped:**
- `/portal/(app)/` route group — nested authenticated shell, same URL paths.
- `/portal/(app)/layout.tsx` — defence-in-depth auth check + renders the
  bottom pill nav; falls back to a "Portal preview" demo-mode banner when
  Supabase env vars aren't set yet, so the chrome can be previewed before
  the backend lands.
- `PortalPillNav` — bottom-centered floating pill, mirrors the public
  site's top pill. Sliding red indicator tracks the active route with a
  spring curve; drops labels at narrow widths; icons bump to 18px when
  labels hide so they keep presence. Honors `env(safe-area-inset-bottom)`
  so iOS home bar never clips it.
- `CommandPalette` — ⌘K / Ctrl+K global shortcut. cmdk-based, reads from
  the single nav-config list so new routes appear automatically. Includes
  Sign-out as an Account action. Mobile shows an icon-only trigger.
- `NotificationBell` — scaffold with popover, zero unread, empty state;
  real realtime subscription wires in Chunk 9.
- `UserMenu` — avatar (initial) with dropdown: Settings · Back to main
  site · Sign out. Outside-click + Escape to close.
- `portal/nav-config.ts` — the one list both the pill and the palette
  read. Adding a route = adding one entry here.
- `PlaceholderPage` — shared template for the five "coming in Chunk N"
  pages so the visual language stays consistent.
- Five placeholder pages: `/portal/{requests,documents,tools,advisories,settings}`.
- Seven new icons added to the kit: Bell, Folder, Tools (wrench), Settings
  (gear), LogOut, Megaphone, Command.

**Design decisions locked:**
- Bottom-centered floating pill nav is the portal's defining chrome.
- Aux pill (⌘K + bell + avatar) floats alongside the main pill on the
  same line, right side, so every action is reachable without hunting.
- Parent `/portal/layout.tsx` keeps the minimal "Back to site" + theme
  toggle top bar — same for sign-in page and authenticated pages.
- Every placeholder page is wrapped in the `(app)` route group so it
  inherits the shell with zero per-page code.

**Verified live:**
- Pill nav renders at desktop + mobile; red indicator slides between tabs.
- Mobile icons visible at 18px; aux pill compact (search+bell+avatar).
- Bell popover opens, UserMenu dropdown opens, both close on outside
  click and Escape.
- No horizontal overflow at 375px.
- Build + lint + type-check all clean.

### Chunks 4-10

### Chunk 4 — Dashboard widget framework + first widgets (✅ shipped)

**Shipped:**
- `src/lib/data/` — one fetcher per source, all returning the same
  `FetchOutcome<T>` shape so the UI only has one error path to handle:
  - `markets.ts` → jsdelivr currency-api (no key, daily refresh, 1h cache).
    Primary + CDN fallback; reports TZS headline + EUR/KES/CNY/ZAR/GBP.
  - `weather.ts` → Open-Meteo (no key, hourly refresh, 30m cache). Dar +
    three corridor waypoints (Morogoro, Dodoma, Mbeya). WMO code → short label.
  - `holidays.ts` → Nager.Date (no key, daily cache). Tanzania + 6 regional
    partners. Sorts by days-away, filters out past.
- `src/components/portal/widgets/Widget.tsx` — generic widget frame with
  four states: success, `WidgetSkeleton`, `WidgetError`, `WidgetEmpty`.
  "Updated X ago" footer, optional stale badge, optional "see all" link.
- `ChipStrip.tsx` — horizontally scrollable ribbon of 4 chips: USD→TZS
  rate, Dar temperature, port status (Chunk 5 wiring), pending count.
  Each chip is its own server component so a single slow source only
  hides one chip.
- `MarketsWidget.tsx` — headline "1 USD BUYS X TZS" + 5-column cross rates.
- `WeatherWidget.tsx` — Dar headline + 3-city corridor row.
- `CalendarWidget.tsx` — upcoming public holidays, EAC + corridor.
- `YourActivityWidget.tsx` — empty-state WidgetEmpty variant with a
  "Start a new request" CTA; branches copy for demo vs real sign-in.
- `src/app/portal/(app)/dashboard/page.tsx` — rewritten to compose
  everything. Each widget is its own Suspense boundary so one slow source
  only slows its own tile. Includes 3 operational placeholders that keep
  the grid shape stable for Chunk 5.

**Safety invariants added:**
- Every external fetch wraps `AbortSignal.timeout(5s)` — no widget can
  hang the dashboard.
- Primary + fallback source on markets; if both fail, the widget renders
  a WidgetError with the real reason rather than a mystery blank.
- `FetchOutcome<T>` discriminated union forces the UI to handle both ok
  and error paths — the type system refuses to let an error slip through.
- All widgets are server components → secrets stay server-side, no public
  API key is ever embedded in client JS.
- Horizontally scrollable chip strip hides its scrollbar on webkit but
  keeps keyboard scroll working (snap-x).
- Each widget shows a timestamp; stale data never looks fresh.

**Verified live (free APIs responding):**
- Markets: 1 USD = 2,664 TZS, cross rates loaded.
- Weather: Dar 30° Mostly clear, Morogoro 32° Clear, etc.
- Calendar: 6 upcoming holidays — Siku ya Uhuru, Jamhuri Day, Krismasi,
  Christmas Day (KE/UG/RW).
- Dashboard SSR renders in <1s; widgets stream in via Suspense.
- Mobile dashboard stacks cleanly at 375px; chip strip scrolls horizontally.
- Build + lint + type-check all clean.

### Chunk 5 — AIS vessel ingest + operational widgets (✅ shipped)

**Shipped:**
- `src/lib/data/vessels.ts` — WebSocket client (via `ws`) for the
  aisstream.io free feed. Subscribes to three bounding boxes (Dar + Tanga
  + Mtwara port/anchorage), collects position reports for 6s, closes,
  returns a `VesselSnapshot`. Wrapped in `unstable_cache` with 5-min
  revalidate so repeat requests don't re-open the stream. Graceful
  fallback when `AISSTREAM_API_KEY` is missing.
- `src/lib/data/operations.ts` — static facts for 3 ports, 4 ICDs, 5
  border posts, 3 weighbridges. Each facility has name, region, blurb,
  operating windows per day group (mon-fri / mon-sat / mon-sun), optional
  source link. Hand-curated from TPA/TRA notices.
- `src/lib/data/timeTz.ts` — `statusFor(windows)` computes live
  open/closed in Africa/Dar_es_Salaam time using Intl, no library.
  Returns `{open, label, tone, current}` with "Open · until 18:00" /
  "Open · 24/7" / "Closed · opens tomorrow 06:00" copy.
- `PortStatusWidget.tsx` — three ports stacked, each with the TZ-time
  open/closed pill + an AIS-derived congestion pill. Congestion rule:
  cargo-class vessels only (ITU-R M.1371-5 ship types 60, 70-89),
  ≤4 Green, 5-8 Amber, ≥9 Red.
- `FacilityGridWidget.tsx` — one generic grid used for Borders, ICDs,
  Weighbridges. Same silhouette, same open/closed pill, different data.
- `ChipStrip` updated — Dar Port chip now shows real vessel count +
  heuristic label ("0 vsl · clear" / "7 vsl · moderate" / "12 vsl · busy").
- Dashboard composition updated — 3-column grid of 7 widgets (Ports,
  Markets, Weather, Borders, ICDs, Weighbridges, Calendar), each
  Suspense-wrapped. Placeholders from Chunk 4 removed.

**Safety invariants added:**
- AIS WebSocket wrapped in a Promise that resolves on timeout OR error,
  never rejects — can't crash the server component tree.
- Vessel feed being unavailable doesn't block the widget — ports still
  render with operating hours and a "no feed" congestion pill.
- All operational data runs through the same TZ-aware `statusFor` so
  there's one place to fix if a rule changes (e.g. public holiday
  closures when the admin UI lands in Chunk 9).
- 5-min cache means one cold request per 5 min pays the 6s AIS cost;
  every other request gets the snapshot instantly.
- No AIS data leaves the server — the API key never ships to the client.

**Verified live:**
- AIS WebSocket connects, listens, returns a snapshot. Test moment
  showed 0 cargo vessels in all three TZ ports' bounding boxes
  (plausible for the quiet 6s window).
- Operating-hours widgets render correct status: Namanga "Open · until
  22:00", Vigwaza "Open · 24/7", etc.
- Markets, Weather, Calendar still live from Chunk 4.
- Dashboard SSR renders the shell + fast widgets immediately; AIS
  streams in on its own Suspense boundary without blocking the rest.
- Build + lint + type-check all clean.

### Chunk 6 — Tools grid (✅ shipped)

**Shipped:**
- `src/lib/data/incoterms.ts` — all 11 Incoterms 2020 with mode, who-pays
  responsibilities, risk-transfer point, and a practical note.
- `src/lib/data/hs-codes.ts` — starter dataset of ~55 common HS subheadings
  grouped by chapter, each tagged with its typical EAC CET band.
- `src/components/portal/tools/calculators.tsx` — all 10 calculator UIs in
  one file for lean import graph:
  1. **CBM Calculator** (cm/m toggle, qty, container-fit hint)
  2. **Chargeable Weight** (IATA 6000 divisor, actual vs volumetric)
  3. **Container Fit** (20ft/40ft/40HC, pallet dims, floor+stack math)
  4. **Incoterms 2020 Reference** (interactive term picker)
  5. **HS Code Finder** (substring search over starter dataset)
  6. **Currency Converter** (server-fed markets snapshot, 7 currencies)
  7. **Lane Estimator** (promoted — reuses `estimateShipment`)
  8. **Duty Estimator** (promoted — reads tax lines from `estimateShipment`)
  9. **Document Checklist** (promoted — reuses `getRequiredDocuments`)
  10. **PDF Merge** (pdf-lib, lazy-imported on first click, client-side only)
- `src/components/portal/tools/ToolsGrid.tsx` — grid of 10 cards; clicking
  opens the tool in the existing `Dialog` component.
- `src/app/portal/(app)/tools/page.tsx` — rewritten to compose ToolsGrid
  and feed it the live markets snapshot for the converter.

**Safety invariants added:**
- PDF merge is 100% client-side — files never leave the browser; nothing
  is uploaded to our servers.
- pdf-lib is lazy-imported on the merge click, so the ~300KB cost only
  lands when needed — the tools page itself stays light.
- Every calculator validates numeric input through a shared `numOrZero`
  helper so no NaN ever reaches the math.
- Markets snapshot is optional in the converter — if the Markets widget
  failed, the converter shows a "rates unavailable" notice instead of
  calculating with zeros.
- Lane and Duty estimators share their source of truth with the public
  site (`@/lib/quote`) — one formula, one place to update.

**Deferred:**
- Full WCO HS 2022 catalogue (thousands of entries) — stays a starter
  set until Chunk 10 polish adds a lazy-loaded JSON.
- Container 3D visualizer — the current fit planner is numeric only.
- Shareable deep-links per tool with pre-filled inputs — a v1 nicety.

**Verified:**
- Build + lint + type-check all clean (32 pages, 10 tools register).
- Unable to live-screenshot the tools page because it's behind the auth
  gate and the dev server had the full env loaded — browser verification
  happens once the user signs in via magic link. Code paths were all
  type-checked and compile cleanly.

### Chunk 7 — Requests (✅ shipped)

**Shipped:**
- `src/lib/data/requests.ts` — typed data access (list + get + counts by
  bucket). Buckets: active / draft / completed / archived / all.
- `src/app/portal/(app)/requests/actions.ts` — server actions:
  `createRequest` (zod-validated, writes audit via `write_audit` RPC),
  `submitDraft` (draft → submitted), `archiveRequest` (owner-only).
- `src/components/portal/requests/StatusPill.tsx` — one source of truth
  for the eight pipeline states, with tones that progress mute → ink → red.
- `src/components/portal/requests/NewRequestForm.tsx` — single-page form
  with "Submit now" and "Save as draft" buttons; only title is required.
- `src/components/portal/requests/RequestsList.tsx` — clickable rows with
  status pill + relative date + friendly empty state.
- `src/app/portal/(app)/requests/page.tsx` — list with bucket filter chips
  (counts per bucket shown in-chip) + "New request" CTA.
- `src/app/portal/(app)/requests/new/page.tsx` — new-request form page.
- `src/app/portal/(app)/requests/[id]/page.tsx` — detail shell with
  header, status pill, meta sidebar, submit/archive actions; two slots for
  Chunk 8's documents + thread components.
- `src/lib/supabase/types.ts` — fixed shape for @supabase/postgrest-js v2:
  added `__InternalSupabase`, `Relationships: []` per table,
  `CompositeTypes`, and the `write_audit` function signature.

**Safety invariants added:**
- Every action validates with zod at the entry point — no raw FormData
  reaches the database.
- Status transitions past `submitted` are admin-only — enforced by RLS,
  not just the app. Owner actions limited to draft→submitted and →archived.
- Audit writes go through SECURITY DEFINER `write_audit` RPC; failures
  are logged but non-fatal, so the primary action never fails because of
  audit plumbing.
- Detail page uses `getRequest()` which respects RLS — someone else's
  request UUID returns `null` → `notFound()`.
- Filter bucket is validated against a whitelist; URL tampering can't
  break the query.
- `revalidatePath` fires on every mutation so list + dashboard stay
  current without client-side refetch.

**Verified:** build + lint + type-check clean (33 pages).
RLS end-to-end test waits for live sign-in of two accounts.

### Chunk 8 — Documents + Brief editor + Messages (✅ shipped)

**Stack audit done before chunk** — removed 4 unused dependencies that had
accumulated: `react-hook-form`, `@hookform/resolvers`, `date-fns`,
`date-fns-tz`. Confirmed every remaining package is actually imported, every
portal component is referenced, zero duplicates.

**Shipped:**
- `src/lib/data/documents.data.ts` — typed read access for `documents` +
  `messages` + `signedDocumentUrl()` for browser-safe file links. Named
  `.data.ts` to avoid collision with the existing `src/lib/documents.ts`
  (public-site HS checklist).
- `src/app/portal/(app)/requests/[id]/actions.ts` — four server actions:
  `uploadDocument` (MIME whitelist + 25 MB cap + per-user rate limit +
  automatic storage-rollback on metadata-insert failure), `deleteDocument`
  (storage object removed only after row delete succeeds), `postMessage`
  (zod + rate limit + HTML-escape + updated_at bump), `updateBrief`.
- `src/components/portal/requests/DocumentsPanel.tsx` — drop-zone uploader
  that handles both click-to-pick and drag-drop; reloads to pick up fresh
  signed URLs after upload (signed URLs are 10-min TTL, so SSR is simpler
  than client cache).
- `src/components/portal/requests/MessagesThread.tsx` — chat-style thread
  with mine-right / other-left alignment; posts via server action +
  `router.refresh()`. Realtime subscription lands in Chunk 9.
- `src/components/portal/requests/BriefEditor.tsx` — first real TipTap
  usage: StarterKit + Placeholder + Link extensions. Compact toolbar
  (bold / italic / bullet / numbered / heading / undo / redo), "Unsaved
  changes" indicator, Discard button. HTML output stored in
  `requests.cargo_summary`.
- Request detail page rewritten to compose the three real panels in place
  of the Chunk-7 placeholder cards; all three fetch in parallel to keep
  wall-clock to one round-trip.

**Safety invariants added:**
- Upload MIME whitelist (PDF, images, Office, CSV/text) stops a malicious
  file from being served as, say, `text/html` from a signed URL.
- 25 MB per-file cap enforced in the action AND the schema CHECK — double
  gate.
- Storage object is rolled back if the metadata INSERT fails, so no
  orphan files pile up.
- Signed URLs are 10-minute TTL — if a URL leaks, it stops working fast.
- Message bodies are HTML-escaped BEFORE storage, then rendered with
  dangerouslySetInnerHTML — the escape is the only XSS defence and lives
  in one named function.
- Per-user rate limits: 20 uploads/min, 30 messages/min.

**Deferred:**
- Realtime subscription on messages/documents → Chunk 9.
- Inline PDF/image viewer modal → keeping "open in new tab" via signed URL
  for now; dedicated viewer is v1 polish.
- Admin "internal notes" messages (`is_internal = true`) → Chunk 9.

**Verified:** build + lint + type-check all clean (34 pages).

### Chunk 9 — Notifications + Admin inbox (✅ shipped)

**Shipped:**
- `src/lib/data/notifications.ts` — typed read + service-role writer.
  `listAdminUserIds()` + `createNotifications()` for the fan-out path.
- `src/app/portal/(app)/notifications/actions.ts` — user-facing mark-read
  mutations (single + mark-all).
- `src/lib/data/requests.constants.ts` — NEW. Pure-constant extraction
  from `data/requests.ts` so client components can import `STATUS_LABELS`
  etc. without dragging `next/headers` into the browser bundle.
- `src/components/portal/NotificationBell.tsx` — rewritten. Pre-fetched
  initial state from the server, then a Supabase Realtime channel scoped
  to the current user id (`filter: user_id=eq.<id>`). Instant inserts
  without a page refresh. Unread badge, mark-all-read, click-to-navigate
  to the referenced request.
- Message action updated to **fan out notifications** on post: client
  messages notify every admin; admin messages notify only the request
  owner. Non-fatal — a failed notification never fails the primary action.
- Owner notifications also trigger a transactional email via Mailtrap,
  so a client who's offline still finds out an admin replied.

**Admin surface:**
- `src/lib/data/admin.ts` — `currentUserIsAdmin()` RPC gate + inbox
  queries + `emailFor()` resolver via the admin client.
- `src/app/portal/(app)/admin/page.tsx` — admin-only inbox with three
  filter tabs (Unassigned, Mine, All active), SLA dots (green /
  amber / red based on last-update age, pulsing when ≥8h stale), 404
  for non-admins so the route doesn't advertise itself.
- `src/app/portal/(app)/admin/actions.ts` — `adminChangeStatus`,
  `adminClaim`, `adminUnassign`. Each re-verifies `is_admin()` at the app
  layer on top of the RLS gate — defence in depth.
- `src/components/portal/admin/AdminControls.tsx` — status picker +
  claim/unassign controls that mount into the request detail sidebar
  only when `isAdmin === true`.
- Status changes notify the request owner in-app + by email.

**Internal notes:**
- `postMessage` action accepts `isInternal` (admin-only; RLS enforces).
- `MessagesThread` now accepts an `isAdmin` prop; renders:
  - "Internal note (admins only)" checkbox on the composer for admins
  - Dashed-red bubble + "INTERNAL" badge on the message row
  - Admin-only visibility (RLS hides the row entirely from the request owner)

**Safety invariants added:**
- Service-role writes are contained to `data/notifications.ts` +
  `data/admin.ts` — no other module touches `createAdminClient()`, so
  bypass-RLS surface stays small and auditable.
- Realtime subscription uses a server-side filter (`user_id=eq.<id>`),
  so a client-side bug cannot leak another user's notifications.
- Admin actions re-verify `is_admin()` even though RLS already does — a
  logic error in a policy becomes a 403 at the app layer rather than a
  silent success on the wrong row.
- Internal notes have THREE independent gates: the UI toggle only shows
  to admins, the server action re-checks admin before setting `is_internal`,
  and the RLS insert policy rejects `is_internal = true` from non-admins.

**One-time Supabase dashboard step required:**
- **Database → Replication → `public` schema → enable Realtime on the
  `notifications` table.** Without this, the NotificationBell's Realtime
  channel receives no inserts — initial server-rendered list still works,
  but the live bell won't tick until the page is reloaded.

**Verified:** build + lint + type-check all clean (35 pages).
Full behaviour requires two signed-in users — a non-admin posting on
their own request, then an admin viewing `/portal/admin` and replying.

### Chunk 10 — Dashboard wiring + Terms + Settings + Data export + Delete (✅ shipped)

**Owed from Chunk 7 — now live:**
- `listRecentRequests(5)` + `pendingCount()` added to `data/requests.ts`.
- Dashboard page fetches both in parallel with the user read.
- `YourActivityWidget` rewritten to render the 5 most-recently-updated
  requests as clickable rows with status pills; demo-mode / empty-state
  branches preserved.
- `PendingChip` in the chip strip now pulls the real count and switches
  to the red/accent tone when > 0.

**Terms + Privacy acceptance:**
- `src/components/portal/TermsAcceptance.tsx` — soft banner above the
  dashboard for users whose `profiles.terms_accepted_at` is null.
  Links to `/terms` and `/privacy` (public-site pages), one-click Accept.
- `createRequest` action now gates **Submit** on acceptance (drafts are
  still allowed) — belt-and-braces check backing the banner.
- `settings.acceptTerms()` server action records the timestamp.

**Settings page** (replaces the Chunk-3 placeholder):
- `/portal/settings` — Profile section + DataExport + DeleteAccount cards.
- `src/components/portal/settings/ProfileForm.tsx` — display name, phone,
  company; email shown but read-only (changing the account email is a
  Supabase auth flow, not a profile edit).
- `src/app/portal/(app)/settings/actions.ts` — `updateProfile`,
  `acceptTerms`, `exportMyData`, `deleteMyAccount`, all Zod-validated.
- "Terms accepted on <date>" shown below the profile form once accepted.

**Data export:**
- `exportMyData()` serialises profile + all requests + authored messages
  + uploaded-document metadata into one JSON file; client turns it into
  a download without leaving the page. Each query is RLS-scoped — never
  returns another user's data.

**Delete my account:**
- Type-DELETE-to-confirm UI in `DangerZone.tsx`.
- `deleteMyAccount` uses `createAdminClient().auth.admin.deleteUser()`
  because `auth.users` isn't writable by the regular roles. Gated by
  the caller's own session, so cannot delete anyone else.
- Cascade deletes clean up `profiles → requests → documents / messages
  / notifications` via the FK chain. Audit entries authored by the
  deleted user keep their row but `actor_id` becomes null (ON DELETE
  SET NULL from Chunk-1 schema).
- Session burnt on signOut() and the user is redirected to
  `/portal?error=account_deleted` (friendly post-delete landing).

**Verified:** build + lint + type-check all clean (35 pages).

### Pilot polish pass 1 (✅ shipped)

- **DOMPurify** on message body HTML — two-layer defence: escape first,
  then sanitize with a strict tag allowlist. Makes it safe to swap in a
  rich-text composer later without touching this path.
- **Sentry wire-up** — `sentry.{client,server,edge}.config.ts` +
  `instrumentation.ts` with `onRequestError`. Fully gated on
  `NEXT_PUBLIC_SENTRY_DSN`; absent DSN = silent no-op (no traffic, no
  logs). Server config scrubs `authorization` / `cookie` headers before
  emitting, so secrets never land in the error reporter. 10% trace
  sampling default to protect free-tier quota.
- **Notification preferences** — new `src/lib/prefs.ts` with typed
  `NotificationPrefs` + `withDefaults()` reader. Stored in existing
  `profiles.dashboard_prefs` JSON column (no schema change needed).
  Two toggles in Settings: email on status change, email on message.
  Both message fan-out (requests/[id]/actions.ts) and status-change
  fan-out (admin/actions.ts) read the recipient's prefs before sending
  — in-app notifications still fire regardless.
- **Mobile sweep** — portal landing + home verified at 375px wide:
  no horizontal overflow, zero console errors, nav + hero + form card
  stack correctly, auth gate still bounces unauthenticated access.

### Tier 1 — Pilot polish pass 2 (✅ shipped 2026-11-26, commit `ca8cbd16`)

Twelve-item polish batch (items 6–17). Each item adversarially reviewed by a
3-dimension workflow (correctness, security, reliability-UX) and the
confirmed findings fixed before commit.

| # | Item | Primary files |
|---|---|---|
| 6 | DocumentsPanel full reload on upload | `DocumentsPanel.tsx` |
| 7 | TipTap mount flash → stable skeleton frame | `BriefEditor.tsx` |
| 8 | Chip strip edge-fade mask hinting scrollability | `ChipStrip.tsx` |
| 9 | AIS honesty when free tier returns no data | `PortStatusWidget.tsx` + `ChipStrip.tsx` |
| 10 | Stable `/api/portal/documents/[id]/download` route | `download/route.ts` + `DocumentsPanel` |
| 11 | In-portal advisories editor (full CRUD) | `admin/advisories/*`, `AdvisoryForm`, migration `20261126000001` |
| 12 | Email change flow with re-verify | `settings/actions.ts` + `EmailChangeForm` |
| 13 | New-request draft autosave (localStorage) | `NewRequestForm.tsx` |
| 14 | Threaded replies via `parent_id` | `MessagesThread` + `requests/[id]/actions.ts` |
| 15 | Rich-text messages (TipTap composer) | `MessageComposer` + `MessagesThread` |
| 16 | Saved origin/destination locations | `data/requests.ts` + `NewRequestForm` `<datalist>` |
| 17 | Advisories empty-state + 14-day staleness banner | `portal/(app)/advisories/page.tsx` |

Review findings caught and fixed: orphan-reply drop (RLS-hidden internal
parent), sticky `isInternal` state across Reply clicks, AdvisoryForm silent
submit before editor mounted, Ctrl+Enter double-post race.

### Tier 2 — Production readiness (🚧 in progress)

**Update 2026-12-01 — most of Tier 2's code is now shipped** (commits
`1f706ee3`, `d187f5b2`, `dd747021`, `32f23f00`, `401191d2`, `0cfeef16`,
`24d04b76`). See AUDIT.md "Progress log" for the full item→commit map. In short:
- ✅ Observability — client/server/edge Sentry + error boundaries + console capture + central reporter.
- ✅ Security — write_audit anon-revoke, consent-salt soft-fail, Mailtrap sandbox gating, advisories gated to signed-in users, Sentry PII scrub, CSP violation collection (`/api/csp-report`, toward enforced).
- ✅ Reliability — `requireUser`/`requireAdmin` throw-safe guards on every action, `after()` fan-out, middleware try/catch, getPosts no-throw.
- ✅ Performance — route loading skeletons, parallel fetches, optimistic + realtime messaging; notifications already optimistic + realtime.
- ⏳ Needs you: deploy + run pending migrations; set `CLOUDMERSIVE_API_KEY` to activate upload virus scanning; flip CSP to enforced after watching the report logs.
- ◻️ Still open: Playwright E2E, Lighthouse/axe a11y, backup drill, user audit-log viewer, source-map upload, pentest, real-device test.

The original Tier-2 breakdown below predates this work — treat AUDIT.md as authoritative.

**Shipped:**

- ✅ **Cookie consent system** (TZ PDPA 2022 + GDPR extraterritorial)
  - Non-blocking banner + 3-category preference center, equal-weight
    Reject/Preferences/Accept (EDPB 03/2022 anti-dark-pattern compliance).
  - `mcs_consent` HTTP cookie (versioned `v=1`, 6-month max-age, path=/),
    read in RSC via `serverReadConsent` to gate script injection before
    paint; isomorphic `hasAnalyticsConsentInCookieHeader` for edge/client.
  - `consent_log` audit table + migration `20261126000002` with
    pseudonymised IP + user-agent (SHA-256 + server-side salt).
  - Server + edge Sentry `beforeSend` strips IP / UA / URL / referer /
    `event.user` when analytics not granted; always scrubs Authorization /
    Cookie / Upstash token headers. Client Sentry closes on
    `mcs:consent-changed` after mid-session withdrawal.
  - `Cookie preferences` link in public footer AND portal UserMenu so
    withdrawal is as easy as consent anywhere on the site (GDPR Art. 7(3)).
  - Privacy policy §8 rewritten with 7-item disclosure table + accurate
    three-surface Sentry description (server/edge under legitimate
    interest, client gated behind Analytics).
  - Fail-closed in production: throws at startup if `CONSENT_AUDIT_SALT`
    missing or weak; server action refuses cookie write if audit insert
    fails or `SUPABASE_SERVICE_ROLE_KEY` is unset in prod.
  - 11 adversarial review findings caught and fixed (critical server/edge
    Sentry gating, withdrawal path in portal, privacy copy accuracy,
    banner dismissal only-on-save, audit order inversion, salt
    fail-closed, rate-limit fail-closed when no IP, chunked auth cookie
    support, Save/Cancel equal weight, Analytics-checkbox focus-on-open).
  - Files: `src/lib/consent{,-server}.ts`, `src/app/actions/consent.ts`,
    `src/components/consent/*` (7 files), `sentry.{client,server,edge}.config.ts`.

**Needs external input before shipping:**

- ⚠️ **Virus scanning on document uploads** — pick a provider (self-hosted
  ClamAV in a sidecar container vs a hosted scanning API) and wire a
  webhook that quarantines or rejects on detection. Currently only MIME
  whitelist + 25 MB cap guard uploads.
- ⚠️ **Sentry DSN** — set `NEXT_PUBLIC_SENTRY_DSN` + `SENTRY_DSN` in prod
  env. Code is wired; absent DSN = silent no-op.
- ⚠️ **Upstash Redis credentials** — set `UPSTASH_REDIS_REST_URL` +
  `UPSTASH_REDIS_REST_TOKEN`. `src/lib/ratelimit.ts` currently returns
  `success: true` with a warn log when env vars are missing; production
  without them means rate limits are OFF.
- ⚠️ **`CONSENT_AUDIT_SALT`** — set to a 32+ byte secret in production
  env. Prevents the consent-audit `ip_hash` / `user_agent_hash` columns
  from being rainbow-tableable with the published fallback salt. The
  server action will throw at startup if missing in production.
- ⚠️ **Email deliverability** — SPF, DKIM, and DMARC DNS records on the
  sending domain (mechanisedcargo.com). Without them, transactional emails
  (magic links, notifications, email-change confirmations) land in spam.

**Not started:**

- ❌ **Playwright E2E scaffolding + critical-path smoke tests** — zero
  automated tests today. Should cover: magic-link sign-in → create
  request → upload document → send message → admin reply → status
  change → notification.
- ❌ **axe + Lighthouse a11y audit pass** — ARIA labels + focus traps are
  in place on dialogs (CommandPalette, Dialog, UserMenu, NotificationBell,
  PreferenceCenter) but a full page-by-page audit + fix pass hasn't run.
- ❌ **Audit log viewer** — admin UI that reads `consent_log` (consent
  events with pseudonymised identifiers) + `audit_log` (app-level write
  audit from `write_audit` RPC). Both tables exist; no admin surface.
- ❌ **Session rotation UI** — list + revoke active Supabase sessions in
  Settings. Supabase exposes the auth sessions table; needs a DELETE flow.
- ❌ **Backup/restore runbook + drill** — Supabase takes automatic
  backups; nobody has done a restore to verify.
- ❌ **Monitoring/alerting** — no uptime monitor, no SLO dashboards,
  nothing pages ops when the app goes down.
- ❌ **Penetration test** — third-party.
- ❌ **Real-device mobile test** — browser emulator ≠ iOS Safari / Android
  Chrome. Freight ops work from phones.

### Cleanup pass (✅ shipped 2026-11-28)

Five-reviewer adversarial audit (dead code, duplication, over-abstraction,
dependency hygiene, stale comments) ran on top of `ca8cbd16` as workflow
`wf_ab694b98-080`. 62 candidate findings surfaced; 34 survived the verify
phase. Applied 22 in this pass; 12 larger refactors deferred (see below).

**Applied (quick wins + small consolidations):**

| Category | Fix |
|---|---|
| Tooling | `npm run lint` fixed (`next lint` removed in Next 16 → `eslint .`); `@eslint/eslintrc` dead devDep removed |
| Env | `CONSENT_AUDIT_SALT` added to `.env.example` and DEPLOYMENT.md (prod boot would crash without it) |
| Dead code | `FetchOutcome` collapsed to `ok ∨ error` (stale-branch never constructed); `isTableMissing` scaffolding deleted from advisories.ts now the migration is live; `RequestInsert` unused export removed; `MessageComposerEditor` dead re-export removed; `ApiError.retryable` + `RETRYABLE_STATUSES` removed (never read); `LimitResult.{remaining,enabled}` removed (never read); `callbackUrl` signature simplified (removed dead `"reset-password"` union arm) |
| Duplication | `isValidEmail` hoisted to `src/lib/email-validate.ts` so Footer + apiValidation share one implementation (prior Footer copy lacked the 254-char cap) |
| Consistency | Vessel congestion thresholds extracted to `CONGESTION_AMBER_AT` + `CONGESTION_RED_AT` + `classifyCongestion()` in vessels.ts; PortStatusWidget + ChipStrip now share them so the two widgets cannot contradict each other |
| Stale copy | 9 files rewritten to drop dead Chunk-N references + outdated promises: settings lede (said notification prefs were future), dashboard docstring (said Chunk-5 widgets would "drop in"), portal layout JSDoc, CommandPalette (promised Chunk-7+ dynamic entries that never arrived), FacilityGridWidget (promised Chunk-9 admin override), vessels cache (cited Chunk-10 admin), email-fanout comment, request-detail docstring, user-visible HS-search empty state (said "later chunk") |
| Docs | SQL comment added above `organizations` + `organization_members` tables noting they're reserved for future multi-tenant work (both have RLS + types but no app surface today) |

**Deferred to a follow-up cleanup commit** (each worth its own review, blast radius too wide for this pass):

- **D1 — FormField primitive**: extract `<FieldLabel>` + `<TextInput size>` + `<TextArea>` to `src/components/ui/FormField.tsx`; migrate 14 FIELD call sites + 12 LABEL call sites currently copy-pasted across ProfileForm, EmailChangeForm, AdvisoryForm, NewRequestForm, AuthForm, ResetPasswordForm, calculators, QuoteEstimator, QuoteWizard, DocumentChecklistPanel, PreferenceCenter, UserMenu, AdminControls, DangerZone.
- **D2 — EditorToolbarButton + useRichEditor**: three TipTap editors (BriefEditor, AdvisoryForm, MessageComposer) each declare the same toolbar button component + near-identical StarterKit/Placeholder setup.
- **D3 — Server-action guards**: extract `requireAdmin()`, `requireConfigured()`, `zodFieldError()` helpers; current 2-line auth+config preamble repeats 5× in advisories actions and ~16× across all server actions.
- **D5 — Pill primitive**: shared dot-pill shell for StatusPill (requests), StatusPill + CongestionPill (PortStatusWidget), and the inline open/closed badge (FacilityGridWidget) — all reinvent the same `inline-flex ... rounded-pill ...` + `size-1.5 rounded-pill` dot pattern with their own tone maps.
- **D6 — getOwnerEmailContext helper**: dedup the `createAdminClient + profiles.select(dashboard_prefs) + withDefaults` block between the two email notifier paths (`notifyOwnerByEmail` for messages, `notifyStatusChange` for admin status changes).
- **D7 — enforceDualRateLimit helper**: dual-axis per-email/per-IP rate-limit block repeats 4× (signUp, signIn, requestPasswordReset, changeEmail) with only bucket names / limits / noun-phrase differing; `clientIp()` also triplicated.
- **D8 — sanitizeHtml.ts**: consolidate DOMPurify `sanitize()` presets (advisory tags vs message tags, both with `ALLOW_DATA_ATTR: false`) in one file so trust-boundary audits see both allowlists together.
- **D9 — fetchJsonCached helper**: 3 data fetchers (markets, weather, holidays) reimplement the same `fetch(url, { signal: AbortSignal.timeout(5_000), next: { revalidate } })` try/catch.
- **D11 — WidgetEyebrow**: 11 inline copies of the `text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute` eyebrow class across widgets and portal pages.
- **F6 — organizations/organization_members** (option b): if multi-tenant work is actively de-scoped, drop the tables + types + recursion-fix migration. Kept as scaffolding for now with the SQL comment added above.
- **F7 — ApiError** (max tidiness): the current pass dropped `retryable`; `status` and `field` are kept because the JSDoc advertises them and the cost of keeping is near-zero. Can be stripped further if a future decision confirms no retry UX is planned.

The deferred set is roughly a full session's work — the biggest items (D1, D2, D5) touch 10-30 files each and need their own review.

### MVP exit criteria (met)

- [x] Public marketing site production-ready (SEO, responsive, error
      boundaries, graceful degradation)
- [x] Email + password auth with confirmation + reset flows
- [x] Dashboard with 7 live operational widgets + personal activity
      + chip strip + Terms acceptance banner
- [x] Requests: create/list/detail/brief/docs/messages
- [x] Admin: inbox / claim/assign / status transitions / internal notes
- [x] Notifications: in-app with Realtime + email on status + message
- [x] Settings: profile / data export / delete-my-account
- [x] Branded PDFs: estimates, checklists, request summaries
- [x] Ten tools: CBM / chargeable weight / container fit / incoterms
      / HS codes / currency / lane / duty / docs checklist / PDF merge
- [x] RLS as the authoritative gate on every table

Ready for 5-10 friendly pilot users. For a public launch, finish the
Tier 2 items above — the five ⚠️ external-input items are the ones that
unblock the rest; without them we'd be shipping to production with rate
limits disabled, errors not reaching Sentry, email in spam folders, and
compliance-audit evidence that's reversible to the original IPs.
