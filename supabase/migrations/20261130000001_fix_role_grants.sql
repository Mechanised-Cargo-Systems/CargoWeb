-- ─────────────────────────────────────────────────────────────────────────────
-- 20261130000001_fix_role_grants.sql
-- Explicit schema/table/sequence/routine grants for anon + authenticated +
-- service_role.
--
-- Why this exists: every earlier migration assumes Supabase's standard
-- per-project default privileges (auto-granted to anon/authenticated/
-- service_role on anything created in `public`) are already in place —
-- true for a project provisioned the normal way through the Supabase
-- dashboard, which is how the original project was set up. On the new
-- project (new Supabase account), if these migrations were applied through
-- a path that bypasses that automatic bootstrap — e.g. a direct Postgres
-- connection string instead of the SQL Editor / a linked `supabase db push`
-- — every table gets created but never granted to the API roles. The
-- result is Postgres's generic "permission denied for table X" (42501) on
-- every query, raised BEFORE Postgres ever reaches RLS policy evaluation.
-- That matches exactly: [data.requests.*], [data.notifications.list],
-- [data.documents.listAll] all failing the same way, and the Settings
-- "I accept" button failing too (it UPDATEs `profiles`, same root cause).
--
-- Row Level Security is completely unaffected by this file — these grants
-- only unlock table/function access at the role level; the RLS policies in
-- 20261124000002_rls.sql (and the two later migrations) still decide which
-- ROWS are visible or writable. This does not loosen security — it's the
-- exact baseline Supabase grants by default on every project.
--
-- Safe to re-run; every statement is idempotent.
-- ─────────────────────────────────────────────────────────────────────────────

grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant all on all routines in schema public to anon, authenticated, service_role;

-- Cover any table/sequence/function a future migration adds too, so this
-- class of bug can't recur on the next schema change.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on routines to anon, authenticated, service_role;
