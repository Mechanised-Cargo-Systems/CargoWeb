-- ─────────────────────────────────────────────────────────────────────────────
-- 20261126000002_consent_log.sql
--
-- Cookie-consent audit log. Required by Tanzania PDPA 2022 (GN 449C/2023,
-- s. "Record of processing") and GDPR Article 7(1): the controller must be
-- able to demonstrate that the data subject consented. A client-only cookie
-- is not sufficient evidence — a complainant can erase it before contacting
-- the regulator.
--
-- Shape:
--   - user_id nullable so anonymous visitors (public site) are logged with
--     only a session-id hash. Signed-in users carry both.
--   - ip_hash / user_agent_hash are SHA-256 salted — pseudonymised but still
--     unique enough to tie a grant and a later withdrawal together if the
--     user hits the preference center from the same browser.
--   - choices is {necessary: true, analytics: bool, marketing: bool}.
--   - event marks the row's intent: grant (first positive choice), update
--     (changed existing choice), withdraw (rejected all / cleared).
--
-- Trust posture:
--   - Writes go through a server action authenticated by the current request
--     only (no admin RPC from the browser).
--   - RLS allows SELECT only to admins so individual users can't read each
--     other's consent history; no public read path exists.
-- ─────────────────────────────────────────────────────────────────────────────

create table public.consent_log (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid references auth.users(id) on delete set null,
  session_hash    text,
  policy_version  integer not null check (policy_version >= 1),
  choices         jsonb not null,
  event           text not null check (event in ('grant', 'update', 'withdraw')),
  user_agent_hash text,
  ip_hash         text,
  created_at      timestamptz not null default now()
);

create index consent_log_user_idx
  on public.consent_log(user_id)
  where user_id is not null;

create index consent_log_session_idx
  on public.consent_log(session_hash)
  where session_hash is not null;

create index consent_log_created_idx on public.consent_log(created_at desc);

-- RLS ────────────────────────────────────────────────────────────────────────
alter table public.consent_log enable row level security;

-- Only admins read. No general-user policy: the browser never queries this
-- table directly, and admins use it for compliance evidence / disputes.
create policy consent_log_admin_read on public.consent_log
  for select
  using (is_admin());

-- Writes happen through a server action with the service-role client (needed
-- because anonymous visitors on the public site also generate consent rows).
-- No INSERT/UPDATE/DELETE policy — the service-role client bypasses RLS.
