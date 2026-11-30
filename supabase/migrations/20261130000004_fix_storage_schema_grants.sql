-- ─────────────────────────────────────────────────────────────────────────────
-- 20261130000004_fix_storage_schema_grants.sql
-- Same class of bug as 20261130000001, different schema: Supabase Storage's
-- RLS policies live on `storage.objects` (see 20261124000003_storage.sql),
-- which has no explicit GRANT either — it relies on the same automatic
-- default-privilege bootstrap as the `public` schema. The first grant-fix
-- migration only covered `schema public`, so document UPLOAD specifically
-- (the one path that touches storage.objects directly) kept failing with
-- "permission denied" even after that fix resolved every `public`-schema
-- table. This is almost certainly the cause of the "add a document" error
-- reported in production — confirm against the Sentry event for the error
-- digest shown on the oops page if you want certainty before/after running
-- this.
--
-- RLS on storage.objects is unaffected — the three policies in
-- 20261124000003_storage.sql still decide who can read/insert/delete which
-- objects. This only unlocks the schema-level access those policies need
-- to be evaluated at all.
--
-- Safe to re-run.
-- ─────────────────────────────────────────────────────────────────────────────

grant usage on schema storage to anon, authenticated, service_role;

grant select on storage.buckets to anon, authenticated, service_role;
grant all on storage.objects to anon, authenticated, service_role;

alter default privileges in schema storage grant all on tables to anon, authenticated, service_role;
