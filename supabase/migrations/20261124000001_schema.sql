-- ─────────────────────────────────────────────────────────────────────────────
-- 20261124000001_schema.sql
-- Client portal schema. All tables, enums, indexes, and triggers.
-- RLS policies live in the next migration so this file stays declarative and
-- the policy file reads top-to-bottom as the full security posture.
-- ─────────────────────────────────────────────────────────────────────────────

-- Enums ────────────────────────────────────────────────────────────────────────
create type public.profile_role as enum ('member', 'admin');

create type public.request_status as enum (
  'draft',
  'submitted',
  'in_review',
  'quoted',
  'confirmed',
  'in_transit',
  'completed',
  'archived'
);

create type public.org_role as enum ('owner', 'admin', 'member');

-- profiles ─────────────────────────────────────────────────────────────────────
-- One row per auth.users entry. Created automatically by the trigger below so
-- an authenticated user always has a profile to query, even on their first
-- request after sign-in.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name    text,
  phone           text,
  company         text,
  role            public.profile_role not null default 'member',
  terms_accepted_at timestamptz,
  dashboard_prefs jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- organizations ───────────────────────────────────────────────────────────────
-- NOTE: `organizations` + `organization_members` are reserved for future
-- multi-tenant work. No app surface reads or writes them today; every
-- request stays pinned to its creator via `requests.created_by`, and
-- `requests.organization_id` is always null. RLS policies in rls.sql and TS
-- types in src/lib/supabase/types.ts shadow the tables so adding the UI
-- later doesn't need a recursion-fix round-trip (see
-- 20261125000001_fix_rls_recursion.sql).
create table public.organizations (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table public.organization_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  role            public.org_role not null default 'member',
  created_at      timestamptz not null default now(),
  primary key (organization_id, user_id)
);

create index organization_members_user_idx on public.organization_members(user_id);

-- requests ────────────────────────────────────────────────────────────────────
create table public.requests (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid references public.organizations(id) on delete set null,
  created_by       uuid not null references auth.users(id) on delete restrict,
  status           public.request_status not null default 'draft',
  title            text not null,
  direction        text check (direction in ('import', 'export')),
  mode             text check (mode in ('sea', 'air', 'road')),
  origin           text,
  destination      text,
  incoterm         text,
  cargo_summary    text,
  cargo_value_usd  numeric(12, 2),
  assigned_to      uuid references auth.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index requests_created_by_idx on public.requests(created_by);
create index requests_organization_idx on public.requests(organization_id);
create index requests_status_idx on public.requests(status);
create index requests_assigned_to_idx on public.requests(assigned_to);
create index requests_updated_at_idx on public.requests(updated_at desc);

-- documents ───────────────────────────────────────────────────────────────────
create table public.documents (
  id            uuid primary key default gen_random_uuid(),
  request_id    uuid not null references public.requests(id) on delete cascade,
  filename      text not null,
  mime_type     text not null,
  size_bytes    bigint not null check (size_bytes >= 0 and size_bytes <= 26214400), -- 25 MB per file
  storage_path  text not null unique,
  uploaded_by   uuid not null references auth.users(id) on delete restrict,
  uploaded_at   timestamptz not null default now()
);

create index documents_request_idx on public.documents(request_id);

-- messages ────────────────────────────────────────────────────────────────────
create table public.messages (
  id           uuid primary key default gen_random_uuid(),
  request_id   uuid not null references public.requests(id) on delete cascade,
  author_id    uuid not null references auth.users(id) on delete restrict,
  body_html    text not null check (char_length(body_html) <= 20000),
  parent_id    uuid references public.messages(id) on delete set null,
  is_internal  boolean not null default false,
  created_at   timestamptz not null default now()
);

create index messages_request_idx on public.messages(request_id, created_at);

-- notifications ───────────────────────────────────────────────────────────────
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  kind        text not null,
  request_id  uuid references public.requests(id) on delete cascade,
  title       text not null,
  body        text,
  payload     jsonb,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);

create index notifications_user_unread_idx
  on public.notifications(user_id, created_at desc)
  where read_at is null;

-- audit_log ───────────────────────────────────────────────────────────────────
-- Append-only. Policies in the next migration block UPDATE/DELETE from the
-- application entirely; writes are via a SECURITY DEFINER function below.
create table public.audit_log (
  id          bigserial primary key,
  actor_id    uuid references auth.users(id) on delete set null,
  action      text not null,
  target_type text not null,
  target_id   text not null,
  metadata    jsonb,
  created_at  timestamptz not null default now()
);

create index audit_log_target_idx on public.audit_log(target_type, target_id, created_at desc);

-- ─────────────────────────────────────────────────────────────────────────────
-- Triggers & helper functions
-- ─────────────────────────────────────────────────────────────────────────────

-- Keep `updated_at` current without the app having to set it.
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch
  before update on public.profiles
  for each row execute function public.touch_updated_at();

create trigger requests_touch
  before update on public.requests
  for each row execute function public.touch_updated_at();

-- Auto-create a profile row the moment a user signs up. Supabase fires this
-- INSIDE the auth signup transaction — if the profile insert fails, signup
-- rolls back, so the invariant "every auth user has a profile" holds.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper: is the current auth.uid() an admin? Used by RLS policies.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select role = 'admin' from public.profiles where id = auth.uid()),
    false
  );
$$;

-- Helper: does the current auth.uid() belong to a given request?
-- Owner OR in the same organization OR admin.
create or replace function public.is_request_member(request_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.requests r
    where r.id = request_id
      and (
        r.created_by = auth.uid()
        or (
          r.organization_id is not null
          and exists (
            select 1 from public.organization_members om
            where om.organization_id = r.organization_id and om.user_id = auth.uid()
          )
        )
        or public.is_admin()
      )
  );
$$;

-- Append-only audit writer. Application code calls this via RPC; INSERT
-- grants on the table itself go to the service role only.
create or replace function public.write_audit(
  action text,
  target_type text,
  target_id text,
  metadata jsonb default null
) returns void
language sql security definer set search_path = public as $$
  insert into public.audit_log (actor_id, action, target_type, target_id, metadata)
  values (auth.uid(), action, target_type, target_id, metadata);
$$;

-- Lock down the direct table from anonymous/authenticated — only the
-- function above can write. Prevents a compromised policy from forging
-- entries under another actor's id.
revoke insert, update, delete on public.audit_log from anon, authenticated;
grant execute on function public.write_audit(text, text, text, jsonb) to authenticated;
