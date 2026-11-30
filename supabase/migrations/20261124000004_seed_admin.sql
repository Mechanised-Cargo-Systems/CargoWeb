-- ─────────────────────────────────────────────────────────────────────────────
-- 20261124000004_seed_admin.sql
-- One-shot: promote the first MCS admin user to the 'admin' role.
--
-- HOW TO USE
--   1. Sign in once via /portal with the real admin email so the auth.users
--      row + profile row exist.
--   2. Replace the email literal below with that email.
--   3. Run this migration in the Supabase SQL editor (or via the CLI).
--   4. Verify in the portal: the Admin inbox route becomes reachable.
--
-- Safe to re-run: the update targets a specific email and is idempotent.
-- Delete this file once the real admin seeding is handled via a protected
-- admin UI (Chunk 9+).
-- ─────────────────────────────────────────────────────────────────────────────

update public.profiles
   set role = 'admin'
 where id in (select id from auth.users where email = 'REPLACE_WITH_ADMIN_EMAIL@mechanisedcargo.com');
