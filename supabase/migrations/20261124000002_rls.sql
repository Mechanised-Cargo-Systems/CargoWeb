-- ─────────────────────────────────────────────────────────────────────────────
-- 20261124000002_rls.sql
-- Row-Level Security — the real access control layer.
-- Rule: every table in `public` has RLS on. No table ships with "permissive
-- for all"; if a policy is missing, the row is unreachable. Admins read
-- everything; members only see their own data (or their org's).
-- ─────────────────────────────────────────────────────────────────────────────

-- Enable RLS on every portal table.
alter table public.profiles             enable row level security;
alter table public.organizations        enable row level security;
alter table public.organization_members enable row level security;
alter table public.requests             enable row level security;
alter table public.documents            enable row level security;
alter table public.messages             enable row level security;
alter table public.notifications        enable row level security;
alter table public.audit_log            enable row level security;

-- profiles ────────────────────────────────────────────────────────────────────
create policy "profiles_self_read" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

create policy "profiles_self_update" on public.profiles
  for update using (id = auth.uid())
  with check (
    id = auth.uid()
    -- A user cannot promote themselves to admin — that's an admin-only move,
    -- handled server-side with the service-role client.
    and role = (select role from public.profiles where id = auth.uid())
  );

create policy "profiles_admin_update" on public.profiles
  for update using (public.is_admin());

-- organizations ───────────────────────────────────────────────────────────────
create policy "organizations_member_read" on public.organizations
  for select using (
    exists (
      select 1 from public.organization_members om
      where om.organization_id = id and om.user_id = auth.uid()
    )
    or public.is_admin()
  );

create policy "organizations_insert_self" on public.organizations
  for insert with check (created_by = auth.uid());

-- organization_members ────────────────────────────────────────────────────────
create policy "org_members_self_read" on public.organization_members
  for select using (
    user_id = auth.uid()
    or exists (
      select 1 from public.organization_members self
      where self.organization_id = organization_id and self.user_id = auth.uid()
    )
    or public.is_admin()
  );

create policy "org_members_owner_write" on public.organization_members
  for all using (
    exists (
      select 1 from public.organization_members owner
      where owner.organization_id = organization_id
        and owner.user_id = auth.uid()
        and owner.role in ('owner', 'admin')
    )
    or public.is_admin()
  );

-- requests ────────────────────────────────────────────────────────────────────
create policy "requests_member_read" on public.requests
  for select using (
    created_by = auth.uid()
    or (
      organization_id is not null and exists (
        select 1 from public.organization_members om
        where om.organization_id = organization_id and om.user_id = auth.uid()
      )
    )
    or public.is_admin()
  );

create policy "requests_insert_self" on public.requests
  for insert with check (created_by = auth.uid());

-- Owners update their own request — but only certain status transitions.
-- Advancing past `submitted` is admin-only (enforced here, not just in app).
create policy "requests_owner_update" on public.requests
  for update using (created_by = auth.uid())
  with check (
    created_by = auth.uid()
    and status in ('draft', 'submitted', 'archived')
  );

create policy "requests_admin_update" on public.requests
  for update using (public.is_admin());

-- documents ───────────────────────────────────────────────────────────────────
create policy "documents_member_read" on public.documents
  for select using (public.is_request_member(request_id));

create policy "documents_member_insert" on public.documents
  for insert with check (
    public.is_request_member(request_id) and uploaded_by = auth.uid()
  );

create policy "documents_owner_delete" on public.documents
  for delete using (uploaded_by = auth.uid() or public.is_admin());

-- messages ────────────────────────────────────────────────────────────────────
-- Internal messages (admin-only notes) are hidden from members by the
-- `not is_internal or is_admin()` clause.
create policy "messages_member_read" on public.messages
  for select using (
    public.is_request_member(request_id) and (not is_internal or public.is_admin())
  );

create policy "messages_member_insert" on public.messages
  for insert with check (
    public.is_request_member(request_id)
    and author_id = auth.uid()
    and (not is_internal or public.is_admin())
  );

-- Messages are immutable once posted — no edit, no delete. Admins can
-- hide via moderation later (v1 feature; add a `hidden_at` column then).

-- notifications ───────────────────────────────────────────────────────────────
create policy "notifications_self_read" on public.notifications
  for select using (user_id = auth.uid());

create policy "notifications_self_update" on public.notifications
  for update using (user_id = auth.uid());

-- Inserts come from server-side code (service role or the notification
-- function) — no policy here, so RLS blocks client inserts entirely.

-- audit_log ───────────────────────────────────────────────────────────────────
-- Admins read; nobody writes directly (the write_audit() function in the
-- schema file is the only path in).
create policy "audit_admin_read" on public.audit_log
  for select using (public.is_admin());
