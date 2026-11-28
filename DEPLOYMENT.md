# Production deployment — one-shot guide

This is the step-by-step for taking the current codebase from dev-on-localhost
to real-URL-serving-real-users. Nothing in here changes code; it's all
dashboard config across four services.

Do these in order. Each step says what to check before moving on.

---

## 1. Supabase — create a separate production project

Your dev Supabase project should **not** be the same instance that serves real
users. Keep dev chaotic; keep prod clean.

1. In the Supabase dashboard, create a new project. Region: **eu-west-2
   (London)** — lowest latency to Dar es Salaam while staying on a
   well-supported region.
2. Copy the new URL + anon key + service-role key — you'll paste these into
   Vercel in step 4.
3. SQL Editor → **run every file in `supabase/migrations/` in order**:
   - `20261124000001_schema.sql`
   - `20261124000002_rls.sql`
   - `20261124000003_storage.sql`
   - `20261125000001_fix_rls_recursion.sql` (critical — the Chunk-1 bug fix)
   Each should succeed with no errors. Re-run if interrupted — all are
   idempotent.
4. **Authentication → URL Configuration**:
   - Site URL: `https://mechanisedcargo.com`
   - Redirect URLs: add exactly
     ```
     https://mechanisedcargo.com/portal/auth/callback
     https://mechanisedcargo.com/portal/**
     ```
5. **Authentication → Emails → SMTP Settings**: enable Custom SMTP; see §2
   below for values (do §2 first and come back).
6. **Authentication → Providers → Email**:
   - Confirm email: ON (the whole flow assumes this).
   - OTP expiration: 3600 seconds (1 hour) — matches our UI copy.
7. **Database → Replication → `public` schema**: enable realtime on the
   `notifications` table only. (The `NotificationBell`'s Realtime channel is
   silent without this.)
8. After first sign-up with the real admin email, run
   `supabase/migrations/20261124000004_seed_admin.sql` once (edit the email
   at the top) to promote that user to admin.

**Verify §1 by:** signing up a test account through the deployed portal.
Email arrives, click confirms, land on dashboard, no errors.

---

## 2. Mailtrap — move from Sandbox to Live Sending

Sandbox was fine for dev — it only lands in Mailtrap's test inbox. Production
needs real delivery to real inboxes.

1. Mailtrap → **Email Sending → Sending Domains → Add domain** → `mechanisedcargo.com`.
2. Mailtrap gives you three DNS records (SPF / DKIM / DMARC). Add them to
   your DNS provider (whoever hosts mechanisedcargo.com's zone). Wait for
   Mailtrap to verify — usually 5-30 minutes.
3. Mailtrap → **Email Sending → <your domain> → Integration → SMTP**. Copy:
   - Host: `live.smtp.mailtrap.io`
   - Port: `587`
   - Username: literal word `api`
   - Password: the long string shown (NOT the API token used by `MAILTRAP_TOKEN`
     in our env — they're different credentials)
4. Paste those into Supabase (§1 step 5) under SMTP Settings:
   - Sender email: `noreply@mechanisedcargo.com`
   - Sender name: `Mechanised Cargo Systems`

**Verify §2 by:** triggering a password-reset email to a real inbox from
the deployed portal. It should arrive from `noreply@mechanisedcargo.com` within
~30 seconds, land in the main inbox (not spam), SPF and DKIM pass in the
headers.

---

## 3. Upstash + AIS Stream + Sentry — production credentials

Each service has a free tier that's sufficient for a pilot. Create a
separate production credential for each so dev and prod don't share
rate-limit counters, vessel-feed quotas, or error reports.

- **Upstash Redis**: create a new database. Same region as Supabase
  (eu-west-2). Copy `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`.
- **AIS Stream**: not strictly required — the Ports widget degrades
  gracefully to operating-hours only if the key is absent. If you want live
  vessel counts in prod, use the dev key or generate a new one.
- **Sentry**: create a new Next.js project. Copy the DSN into both
  `NEXT_PUBLIC_SENTRY_DSN` and `SENTRY_DSN`. Without a DSN, Sentry's init
  no-ops silently (zero error reporting, zero performance cost). Highly
  recommended for prod.

---

## 4. Vercel — deploy

1. Push the repo to GitHub (private is fine; Vercel reads from either).
2. Vercel dashboard → **Add New → Project → Import** the repo. Framework
   auto-detects as Next.js.
3. **Settings → Environment Variables**: paste every variable from
   `.env.local` into the "Production" scope. Specifically:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
   - `AISSTREAM_API_KEY` (optional)
   - `MAILTRAP_TOKEN` (API token; separate from the SMTP creds used by
     Supabase)
   - `MAIL_FROM="Mechanised Cargo Systems <noreply@mechanisedcargo.com>"`
   - `NEXT_PUBLIC_MAPBOX_TOKEN`
   - `NEXT_PUBLIC_SITE_URL=https://mechanisedcargo.com`
   - `NEXT_PUBLIC_SENTRY_DSN` + `SENTRY_DSN` (optional)
   - `CONSENT_AUDIT_SALT` (**required** — 16+ characters; generate with
     `openssl rand -base64 32`; absence crashes the server at first consent
     action import)
   - `SINAY_API_KEY`, `SINAY_API_URL` (when tracking is live)
4. **Settings → Domains**: add `mechanisedcargo.com` and `www.mechanisedcargo.com`.
   Vercel gives you the DNS records; add to your DNS provider. Wait for
   propagation (usually <15 min).
5. Deploy.

**Verify §4 by:** `https://mechanisedcargo.com` loads over HTTPS, no mixed
content warnings, every public page renders, portal sign-in flow completes
end-to-end.

---

## 5. Final security + RLS verification before going live

1. Run `supabase/tests/rls-two-user-verification.sql` against the **production**
   Supabase project with two real user UUIDs. The `do $$ ... $$` block must
   raise `PASS`, not `FAIL`. Also run the manual UI checklist at the bottom
   of that file.
2. Hit `https://mechanisedcargo.com` with [securityheaders.com](https://securityheaders.com)
   and confirm you get at least an A. The response should include
   `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`,
   `Referrer-Policy`, `Permissions-Policy`, and
   `Content-Security-Policy-Report-Only`.
3. Hit `https://mechanisedcargo.com` with [Mozilla Observatory](https://observatory.mozilla.org/)
   for a second opinion on headers + TLS.
4. Open the deployed portal in a fresh incognito, right-click → Inspect →
   Network tab → confirm the Supabase service-role key is **never** present
   in a network response body or request body from the client.

---

## 6. Post-launch monitoring (set these up once, forget)

- **Sentry**: once DSN is set, errors flow in automatically. Set up a Slack
  integration so issues DM you. Tune the 10% trace sample rate per volume.
- **Vercel Analytics + Speed Insights**: already wired in the layout.
  Dashboard at Vercel → Project → Analytics.
- **Supabase**: Dashboard → Reports → check daily active users + DB CPU +
  realtime connections. Free-tier soft-pauses an idle project — pilot
  traffic should be enough to keep it warm.
- **Upstash**: Dashboard → Metrics. 10k requests/day free is comfortable
  for a pilot.
- **Mailtrap**: Dashboard → Email Logs. Check for bounces after the first
  real sends.

---

## 7. Backout plan

If something goes badly wrong after launch:

1. **Immediate**: Vercel → Deployments → previous good deploy → **Promote
   to Production**. One click; rollback in seconds.
2. **Database-wide**: Supabase Pro has daily backups. Free tier has none
   — if you're on free and need PITR, upgrade before launch.
3. **Nuke-and-pave**: if a prod Supabase migration goes sideways, you can
   point `NEXT_PUBLIC_SUPABASE_URL` at a fresh project, re-run the four
   SQL files, and be back up in ~5 minutes. Data for users signed up in
   the interim is lost; weigh accordingly.

---

Everything above is one-time setup. After this, deploying is `git push` and
Vercel takes care of the rest.
