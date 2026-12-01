-- ─────────────────────────────────────────────────────────────────────────────
-- 20261201000005_narrow_default_privileges.sql
-- Narrows the forward-looking grant footgun from 20261130000001.
--
-- That migration set `alter default privileges in schema public grant ALL on
-- tables to anon, authenticated` so the API roles would pick up access on any
-- future table automatically. ALL includes TRUNCATE / REFERENCES / TRIGGER,
-- which the PostgREST API roles never need. Narrow the DEFAULT privileges for
-- future tables to plain DML (SELECT/INSERT/UPDATE/DELETE); RLS still decides
-- which rows each role can touch. service_role keeps ALL (it's the trusted
-- admin). The one-time catch-up grants already applied to existing tables are
-- left as-is.
--
-- NOTE: this narrows privileges, it does NOT enable RLS on future tables — a
-- new table must still `enable row level security` itself. Until there's CI,
-- the manual guard is: every new public table ships with RLS in the same
-- migration (grep the schema for `enable row level security`).
--
-- Safe to re-run.
-- ─────────────────────────────────────────────────────────────────────────────

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated;
