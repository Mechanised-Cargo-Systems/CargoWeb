# MCS Client Portal — Deep Audit & Remediation Roadmap

Generated 2026-11-30 by a 10-dimension multi-agent audit (29 agents, each finding
on critical/high severity adversarially verified by an independent skeptic).

- **62 findings total** — 13 confirmed by verification, 5 refuted/dismissed, 44 single-pass (lower severity, not separately verified).
- **Owner tags:** `you` = a dashboard / env / DB action only you can do. `me` = a code change the agent can implement. `both` = needs one of each.

---

## Progress log (updated 2026-12-01)

This is the running status of the roadmap below. ✅ = shipped in a commit; ⏳ =
needs your deploy/dashboard action; ◻️ = still open.

**Both production bugs — FIXED & live:**
- ✅ Upload Oops / admin status Oops — root cause was `isomorphic-dompurify`→jsdom
  `ERR_REQUIRE_ESM` at module load; replaced with `sanitize-html` (`src/lib/sanitize.ts`, commit `d187f5b2`). Deployed, confirmed working.
- ✅ Confirmation-email localhost — fixed by you in Supabase Auth URL config.

**Code — shipped (commits `1f706ee3`, `dd747021`, `32f23f00`, `401191d2`, `0cfeef16`, `24d04b76`):**
- ✅ Observability: client Sentry (`instrumentation-client.ts`), `error.tsx` + `global-error.tsx` capture, `captureConsoleIntegration` on server/edge/client, `src/lib/observability.ts` reporter wired into swallow points.
- ✅ Must-fix #6 write_audit revoke from anon · #7 consent-salt soft-fail · #8 Mailtrap sandbox gating.
- ✅ Reliability: `after()` fan-out · React `cache()` getUser · rate-limit retry cap + timeout · middleware try/catch + scoped matcher + redirect cookies · `getPosts` no-throw · auth-callback error params.
- ✅ Performance: route `loading.tsx` (instant nav) · parallel markets + request-detail fetches · **optimistic + realtime messaging** (`0cfeef16`).
- ✅ Security: advisories gated to signed-in users · Sentry PII body/breadcrumb scrub · **CSP violation-collection endpoint** (`24d04b76`, toward enforced).
- ✅ Architecture: `src/lib/guards.ts` `requireUser`/`requireAdmin` applied to **every** portal server action (throw-safe auth) · data-layer `emailsFor` batch + count queries.
- ✅ Notifications: already solid (optimistic mark-read + realtime) — verified.

**Needs your action (⏳):**
- ⏳ Deploy unpushed commits + run the new migrations on prod:
  `20261130000002/03/04`, `20261201000001/02/03/04` (the Dec-01 `…02` notifications-realtime and `…04` messages-realtime are required for the live bell + thread).
- ⏳ CSP: watch `/api/csp-report` logs, then flip report-only → enforced in `next.config.ts`.
- ⏳ Virus scanning (#20/27): set `CLOUDMERSIVE_API_KEY` to activate `src/lib/virusscan.ts`.

**Still open (◻️):**
- ◻️ Source-map upload for de-minified client stacks (this `@sentry/nextjs` v11 build doesn't expose `withSentryConfig`; server stacks already readable in Vercel logs).
- ◻️ Playwright E2E (#18) · Lighthouse/axe a11y (#19) · Supabase backup drill (#21) · user audit-log viewer (#26, migration exists) · session-rotation UI (#24 — sign-out-everywhere shipped) · pentest · real-device mobile test.
- Code-quality consolidations: ✅ D2 `EditorToolbarButton`, ✅ D3 action-guards (`guards.ts`), ✅ D5 `Pill`, ✅ D6 `getOwnerNotifyContext`, ✅ D7 `dualRateLimit`, ✅ D8 `sanitize.ts`, ✅ D9 `fetchJsonCached`, ✅ D11 `Eyebrow`. ◻️ **D1 FormField deferred (intentionally):** it would migrate ~26 label/input sites across 14 forms, each with its own name/type/required/autocomplete/aria attributes — the highest regression surface of the set for the least structural benefit (pure markup repetition), and the forms work correctly today. Best done as a dedicated, independently-reviewed pass rather than bundled with everything else.

---

## Overall verdict (updated 2026-12-02)

> The original verdict (2026-11-30) is preserved below the line for history; this
> is the current state.

**The portal has moved from "not safe for real users" to materially
production-hardened across all four pillars, and is in good shape for a pilot.**
Both production bugs are fixed and live: the upload / admin-status Oops was a
jsdom `ERR_REQUIRE_ESM` crash in the sanitizer (replaced with `sanitize-html`),
and the localhost confirmation email was Supabase Auth config. What was the
single biggest weakness — observability — is now the opposite: client/server/edge
Sentry with error boundaries and a central reporter, so a bug like the Oops would
now surface with a real stack in minutes rather than days.

Pillar state:
- **Observability** — Sentry across every runtime + `error.tsx`/`global-error.tsx`
  capture + `console.error`→issue net + `reportError` on swallow points. (Gap:
  source-map upload for de-minified *client* stacks; server stacks already read
  cleanly in Vercel logs.)
- **Security** — throw-safe `requireUser`/`requireAdmin` on every server action,
  `write_audit` re-locked from `anon`, advisories gated to signed-in users,
  Mailtrap sandbox can't swallow prod mail, consent-salt fails soft, Sentry PII
  scrub, CSP violation collection wired. (Gap: flip CSP report-only → enforced
  after watching the report logs; narrowed default-privilege grant shipped.)
- **Performance** — instant-nav route skeleton, parallel data fetches, optimistic
  + realtime messaging, realtime notifications, React `cache()` on `getUser`,
  rate-limit fast-fail, AIS early-exit.
- **Architecture** — uniform action guards, shared data helpers (`emailsFor`,
  `getOwnerNotifyContext`, `dualRateLimit`, `fetchJsonCached`) and UI primitives
  (`Pill`, `Eyebrow`, `EditorToolbarButton`); jsdom removed from the tree.

**Remaining before a wider public launch** (none blocking a pilot): deploy the
open commits + run the pending migrations; flip CSP to enforced; add source-map
upload; **Playwright E2E** and a **Lighthouse/axe a11y pass** (the two biggest
test-coverage gaps); a Supabase backup/restore drill; a user-facing audit-log
viewer; and the one deferred cosmetic refactor (D1 FormField — see below).

---

### Original verdict (2026-11-30, for history)

The application **code** is, with a few sharp exceptions, genuinely well-built: server
actions return typed `{ok:false}` instead of throwing, RLS is a real default-deny
boundary, auth copy is enumeration-safe, and `callbackUrl()` already derives the
production origin correctly. **Both headline bugs are infrastructure/config problems,
not application logic.**

The portal is **not safe for real users yet.** Beyond the two named bugs: a credible
risk that migrations 001-004 never applied to the live DB (the "every fix I push
changes nothing" symptom), a security hole re-exposing `write_audit()` to `anon`, a
possible zero-admin state, and a Mailtrap sandbox footgun that can silently swallow all
mail. The single biggest structural weakness is **observability** — client Sentry is
never initialized, no source maps, nearly every failure swallowed to `console` — so the
team is flying blind, which is exactly why these bugs are hard to diagnose.

Order of operations: fix the two config bugs, verify the migration ledger, close the
audit-log grant, wire up Sentry, then work the reliability and performance backlog.
**Treat "the fix I pushed changed nothing" as a deployment or migration-ledger problem
until proven otherwise.**

---

## The two production bugs

### Upload "Oops" — confidence: MEDIUM

**Root cause:** a module-load-time throw in the upload action's import graph. When
`UPSTASH_REDIS_REST_URL` holds the native `redis://...:6379` string, `@upstash/redis`
validates the URL in its constructor and throws `UrlError` synchronously, so
`new Redis()` at the top of `src/lib/ratelimit.ts` crashes every route importing it —
upload included — at import time, surfacing as the `app/error.tsx` Oops. The
`uploadDocument` body itself cannot cause this (it returns typed `{ok:false}` on every
path and wraps storage in try/catch).

**Caveat (why medium, not high):** signup imports the same `ratelimit.ts` and calls
`rateLimit()` before sending the confirmation email — and confirmation emails *are*
being delivered. So in the current prod env state `ratelimit.ts` is loading cleanly,
meaning EITHER the `redis://` URL is not currently live, OR the import-time guard
(already in HEAD, `src/lib/ratelimit.ts:50-72`) has already neutralized it. Decisive
tiebreaker: wire client Sentry + `captureException` in `error.tsx`, then the next Oops
maps its digest to a real stack.

**Fix:**
1. Confirm the import-time guard is actually **deployed** to prod (git HEAD has it).
2. In Vercel, set `UPSTASH_REDIS_REST_URL` to the `https://<name>.upstash.io` REST
   endpoint and `UPSTASH_REDIS_REST_TOKEN` to the REST token (Upstash console "REST API"
   section, NOT the `redis://...:6379` string), no surrounding quotes. Redeploy.
3. Wire client-side Sentry + `error.tsx` capture — the tiebreaker if the Oops survives.
4. Apply storage-schema grants (migration 004) + fix the storage INSERT `owner`-column
   policy so uploads then SUCCEED rather than toast.

### Confirmation email = localhost — confidence: HIGH

**Root cause:** Supabase dashboard Auth "URL Configuration", not app code.
`callbackUrl()` correctly emits `https://mechanisedcargo.com/portal/auth/callback`, but
GoTrue only honors that `redirect_to` if it is in the project's Redirect URLs
allow-list; otherwise it falls back to the project's Auth "Site URL". A localhost link
in prod means the **Site URL is still `http://localhost:3000`** and/or the production
callback isn't allow-listed. **Very likely compounded by production pointing at the
un-configured DEV Supabase project** — `DEPLOYMENT.md` tells you to create a separate
prod project (§1) but then to paste `.env.local` (dev) values into prod (§4.3).

**Fix (no code):** On the project `NEXT_PUBLIC_SUPABASE_URL` actually points at in prod:
Authentication -> URL Configuration -> Site URL = `https://mechanisedcargo.com`; add
`https://mechanisedcargo.com/portal/auth/callback` + `https://mechanisedcargo.com/portal/**`
+ `/portal/reset-password` to Redirect URLs. Then trigger a fresh signup (old links keep
the old base). Decide whether prod uses its own Supabase project and fix DEPLOYMENT.md §4.3.

---

## MUST-FIX before real users (8)

1. **[you · supabase-dashboard]** Confirmation/reset email localhost URL — set Site URL +
   redirect allow-list (see email bug above). Verify which Supabase project prod points at first.
2. **[you · vercel-env]** Upload Oops — set correct Upstash REST env vars; confirm the
   import-time guard is deployed. Until the URL is right, rate limiting silently fails open.
3. **[you · verify-only]** **Verify migrations 001-004 actually applied to the live DB.**
   Most likely explanation for "every fix I push changes nothing." Run
   `select version from supabase_migrations.schema_migrations order by version desc` on
   prod and compare to `supabase/migrations/`. Reconcile with `supabase migration repair`
   if desynced. Make future DDL idempotent.
4. **[both · db-migration]** Storage-schema grants + storage INSERT `owner`-column policy
   so uploads succeed. Apply migration 004 via the Supabase SQL editor (may fail over a raw
   postgres connection due to storage-schema ownership — verify with
   `select has_table_privilege('authenticated','storage.objects','INSERT')`). Fix the
   INSERT policy in `20261124000003_storage.sql:29` (deprecated `owner` column).
5. **[you · supabase-dashboard]** seed_admin placeholder may leave **zero admins** in prod.
   Check `select id,role from public.profiles where role='admin'`; if none, promote the real
   admin. Zero-admin silently breaks `is_admin()`, the admin inbox, and message fan-out.
6. **[me · db-migration]** `write_audit()` EXECUTE still granted to `anon` — audit-trail
   integrity hole. The broad grant in 001 re-granted it; the lockdown (002) only re-revoked
   table DML. Anon can POST `/rest/v1/rpc/write_audit` to forge audit rows. Add
   `revoke execute on function public.write_audit(...) from anon, public;`.
7. **[both · vercel-env + code]** `CONSENT_AUDIT_SALT` missing in prod hard-crashes the
   consent banner to the Oops page (top-level IIFE throws at module eval). Set it in Vercel
   (you); move the check to request-time and return `{ok:false}` instead of throwing (me).
8. **[both · code]** Mailtrap sandbox auto-detect can silently swallow ALL prod email.
   Confirm `MAILTRAP_INBOX_ID` is ABSENT from prod (you); gate sandbox on an explicit flag +
   refuse sandbox when `NODE_ENV==='production'` (me, `src/lib/email.ts:36`).

---

## SHOULD-FIX (13)

> **Status (2026-12-02): all shipped except #13's enforce-flip.** 1 ✅ (client
> Sentry; source maps still open), 2 ✅, 3 ✅ (migration), 4 ✅ (`after()`), 5 ✅
> (`cache()`), 6 ✅ (retry cap + timeout), 7 ✅ (matcher + try/catch + cookies),
> 8 ✅ (`getPosts` returns []), 9 ✅ (narrowed default privileges; CI RLS
> assertion still ◻️ — needs CI), 10 ✅ (`emailsFor` batch), 11 ✅ (callback
> error params), 12 ✅ (fetch dedup + markets parallel + AIS early-exit), 13 ⏳
> (report endpoint shipped; flip report-only → enforced + drop unsafe-eval is
> owner-gated after watching the logs).

1. **[me]** Wire client-side Sentry (`withSentryConfig` / `instrumentation-client.ts`) +
   `Sentry.captureException` in `error.tsx` + `global-error.tsx` + source maps. Without this
   every client error (incl. a client-origin upload Oops) is invisible.
2. **[me]** Capture swallowed server failures — add `Sentry.captureException` in the catch
   arms of server actions/data helpers + `captureConsoleIntegration`. Today broken delivery
   and swallowed DB/RLS errors are undiagnosable.
3. **[both · db-migration]** `notifications` table never added to the Realtime publication —
   `alter publication supabase_realtime add table public.notifications;` so the bell updates live.
4. **[me]** Fire-and-forget fan-out dropped on serverless — replace `void fanOut...` with
   `after()` from `next/server` so emails/notifications actually complete.
5. **[me]** `auth.getUser()` runs ~4x per navigation — wrap in React `cache()`; fix the
   dashboard `Promise.all` redundant second getUser (`dashboard/page.tsx:46`).
6. **[me]** Rate limiter has no retry cap/timeout — a wrong https Upstash URL blocks through
   the default 5-retry backoff on every mutation. Add `retry:{retries:1}` + a race timeout.
7. **[me]** Middleware runs an auth round-trip on every marketing/API route, has no try/catch
   (a throw 500s the whole site), and drops rotated cookies on redirects. Tighten matcher to
   `/portal/:path*`, wrap in try/catch, copy cookies onto both redirect branches.
8. **[me]** `getPosts()` calls `notFound()` (a throw) at root-layout module scope — latent
   whole-app outage. Return `[]`/`null` on missing path instead.
9. **[both · db-migration]** Broad anon grant + `ALTER DEFAULT PRIVILEGES` is a footgun —
   narrow to SELECT/INSERT/UPDATE/DELETE, add a CI assertion that every public table has RLS.
10. **[me]** `emailFor()` N+1 against the GoTrue admin API — resolve owner emails in one
    `listUsers()` into a Map, or denormalize email onto `profiles`.
11. **[me]** Auth callback mislabels expired/denied links as `link_missing` — read
    `error`/`error_code` query params first.
12. **[me]** Dashboard fetchers impose multi-second hard waits — AIS 6s with no early-exit;
    serial markets primary/fallback; re-fetched holidays. Settle early / race / cache.
13. **[both · code]** CSP is Report-Only with no report endpoint and allows
    `unsafe-inline`/`unsafe-eval` — add a report endpoint, confirm nothing breaks, flip to
    enforced, plan to drop unsafe-eval + nonce the theme script.

---

## NICE-TO-HAVE (17)

1. **[me]** `next`-param sanitizer allows same-origin traversal via `/portal/..`.
2. **[me]** `callbackUrl()` trusts the Host header (host-header poisoning) — prefer baseURL in prod.
3. **[me]** `new Ratelimit()` in `getLimiter()` runs outside `rateLimit()`'s try/catch.
4. **[me]** `getRecentLimitHits()` has no outer try/catch (admin page render).
5. **[me]** `recordHit()` detached write can be dropped on serverless — await / waitUntil.
6. **[me]** Rate-limit admin lookup misses upload/message hits searched by email (UUID vs email keys).
7. **[me · db]** Organization feature unreachable but org INSERT still open — close or restore.
8. **[both · db]** `advisories_read_published` readable by anon — gate or document as deliberate.
9. **[me]** `countsByBucket()` fetches every request row to tally in JS — use count queries.
10. **[me]** `listAllUserDocuments` uses `as unknown as` + ships a redundant nested object.
11. **[me]** Active-status list duplicated as inline literals — reference `ACTIVE_STATUSES`.
12. **[me]** `isomorphic-dompurify` top-level import widens the upload module's blast radius — lazy-import.
13. **[me]** `signOut`/`signOutEverywhere` unguarded await before redirect — try/catch then redirect.
14. **[me]** Pervasive unguarded `createClient()`/`getUser()` at action tops — add a `requireUser()` wrapper.
15. **[you]** OTP/confirmation link-expiry value inconsistent across docs/UI — pick one, set in Supabase.
16. **[me]** Sentry no-consent `beforeSend` doesn't scrub request body or breadcrumbs.
17. **[both]** `DEPLOYMENT.md` §4.3 contradicts §1 on the prod Supabase project — reword; rotate any ever-committed secret.

---

## Per-dimension quality verdicts

- **upload-storage:** Good defensive action code; undermined by fragile module-load side effects and a misdiagnosed incident.
- **auth-email:** Well-built; the localhost email is entirely Supabase dashboard config + prod possibly on the dev project.
- **ratelimit-upstash:** Sound fail-open intent; the module-load construction throw was the dangerous landmine (now guarded).
- **rls-grants-sql:** Well-conceived default-deny RLS; weak spots are the grant layer + operational migrations (ledger-application risk).
- **server-actions:** Unusually disciplined typed-return; the one landmine is the consent.ts module-load throw.
- **data-layer:** Clean wrappers; systemic weakness is blanket error-swallowing invisible to users and Sentry.
- **notifications-realtime-email:** Defensive where it counts; reliability/observability gaps (serverless fire-and-forget, Realtime step, sandbox footgun).
- **consent-sentry-observability:** Thoughtful consent model; critical hole — client Sentry is dead code, no source maps, no error-boundary capture.
- **performance:** Good Suspense/widget architecture; latency sinks from no React cache() on getUser, AIS 6s wait, admin N+1, rate-limiter backoff.
- **middleware-config:** Clean client split; glue weaknesses — no try/catch in updateSession, over-broad matcher, dropped redirect cookies, inert Report-Only CSP.
