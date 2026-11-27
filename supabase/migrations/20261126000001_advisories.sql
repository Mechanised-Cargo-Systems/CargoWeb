-- ─────────────────────────────────────────────────────────────────────────────
-- 20261126000001_advisories.sql
--
-- In-portal advisories. Replaces the MDX-only pipeline (which required a
-- deploy per post) with a DB-backed one admins edit through the portal UI.
-- MDX posts in src/content/advisories/ still ship as history — this table
-- is additive, both sources render into the same /portal/advisories feed.
--
-- Safety posture:
--   - RLS enforces that members see only `published = true` rows.
--   - Admins see every row (drafts included) and are the only principal
--     allowed to INSERT / UPDATE / DELETE.
--   - `body_html` is sanitized by the server action before storage; this
--     table is the trust boundary, not the renderer.
-- ─────────────────────────────────────────────────────────────────────────────

create table public.advisories (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  title         text not null check (char_length(title) between 1 and 200),
  summary       text not null check (char_length(summary) between 1 and 500),
  body_html     text not null check (char_length(body_html) between 1 and 50000),
  tag           text,
  published     boolean not null default false,
  published_at  timestamptz,
  author_id     uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index advisories_published_idx
  on public.advisories(published_at desc)
  where published = true;

create index advisories_slug_idx on public.advisories(slug);

create trigger advisories_touch
  before update on public.advisories
  for each row execute function public.touch_updated_at();

-- RLS ────────────────────────────────────────────────────────────────────────
alter table public.advisories enable row level security;

-- Members see published rows only.
create policy advisories_read_published on public.advisories
  for select
  using (published = true);

-- Admins see everything (drafts included).
create policy advisories_read_admin on public.advisories
  for select
  using (is_admin());

create policy advisories_insert_admin on public.advisories
  for insert
  with check (is_admin());

create policy advisories_update_admin on public.advisories
  for update
  using (is_admin())
  with check (is_admin());

create policy advisories_delete_admin on public.advisories
  for delete
  using (is_admin());
