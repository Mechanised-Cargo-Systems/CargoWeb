-- ─────────────────────────────────────────────────────────────────────────────
-- 20261125000001_fix_rls_recursion.sql
--
-- Fixes "infinite recursion detected in policy for relation
-- `organization_members`" that surfaced on the requests list page.
--
-- Root cause: the Chunk-1 RLS policies have inline EXISTS subqueries that
-- select from `organization_members` to answer "is this user an org
-- member?". When Postgres evaluates that subquery, it must run the policy
-- for `organization_members`, whose body ALSO contains the same subquery
-- → recursion → error.
--
-- Fix for now: since the code hasn't wired up organization-scoped requests
-- yet (every request.organization_id is null in practice), drop the org
-- clause from the affected policies and from `is_request_member`. When
-- orgs land in v1, we'll reintroduce the check through a SECURITY DEFINER
-- helper that properly bypasses RLS during evaluation.
--
-- Safe to re-run (uses DROP POLICY IF EXISTS + CREATE OR REPLACE).
-- ─────────────────────────────────────────────────────────────────────────────

-- ─── requests: drop the org branch from the member-read policy ──────────────
drop policy if exists "requests_member_read" on public.requests;

create policy "requests_member_read" on public.requests
  for select using (
    created_by = auth.uid()
    or public.is_admin()
  );

-- ─── organization_members: drop the self-referencing branch ─────────────────
-- A user can see their own membership rows and admins can see everything.
-- Peer-of-same-org visibility returns in v1 when we have an actual org UI.
drop policy if exists "org_members_self_read" on public.organization_members;
drop policy if exists "org_members_owner_write" on public.organization_members;

create policy "org_members_self_read" on public.organization_members
  for select using (
    user_id = auth.uid()
    or public.is_admin()
  );

create policy "org_members_owner_write" on public.organization_members
  for all using (public.is_admin());

-- ─── is_request_member: same simplification ─────────────────────────────────
-- SECURITY DEFINER + simpler body — no cross-table subquery, no recursion
-- surface at all. Used by the documents, messages, and storage policies.
create or replace function public.is_request_member(request_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.requests r
    where r.id = request_id
      and (r.created_by = auth.uid() or public.is_admin())
  );
$$;
