-- ─────────────────────────────────────────────────────────────────────────────
-- 20261201000003_advisories_members_only.sql
-- Gate advisory reads to authenticated users.
--
-- The original policy (20261126000001) was `using (published = true)` with no
-- auth check, so the `anon` role — i.e. anyone holding the public anon key —
-- could read every published advisory straight off the REST API. Advisories are
-- a signed-in portal feature (corridor notices for clients), not public
-- marketing content, so require a session.
--
-- Safe to re-run.
-- ─────────────────────────────────────────────────────────────────────────────

drop policy if exists advisories_read_published on public.advisories;

create policy advisories_read_published on public.advisories
  for select
  using (published = true and auth.uid() is not null);
