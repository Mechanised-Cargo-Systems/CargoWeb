-- ─────────────────────────────────────────────────────────────────────────────
-- 20261210000001_enforce_request_integrity.sql
-- Makes the database actually enforce the request lifecycle (VERIFICATION.md
-- finding S1).
--
-- The policies in 20261124000002_rls.sql only checked ownership:
--   * requests_insert_self   — `created_by = auth.uid()`. A member holding the
--     public anon key + their own JWT could POST a request straight to
--     PostgREST already marked 'quoted' / 'completed', pre-assigned to any user.
--   * requests_owner_update  — USING checked ownership of the OLD row and WITH
--     CHECK only the RESULTING status. So an owner could move a 'quoted',
--     'in_transit' or 'completed' request back to 'draft' / 'submitted', and
--     rewrite assigned_to / organization_id / created_by-adjacent fields.
--
-- Rules after this migration, for non-admin users (admins, the service role,
-- and the SQL editor are unaffected):
--   INSERT  status must be 'draft' or 'submitted'; assigned_to and
--           organization_id must be null; created_at / updated_at are stamped
--           by the server, not the client.
--   UPDATE  status may only go draft → submitted, or → archived from any
--           status except archived/completed (exactly what the request page
--           offers). id, created_by, assigned_to, organization_id and
--           created_at can never change. Title, direction, mode, origin,
--           destination, incoterm and cargo value are locked once the request
--           leaves draft. The brief (cargo_summary) stays editable for as
--           long as requests_owner_update lets the owner update at all
--           (draft / submitted / archived).
--
-- Violations raise SQLSTATE 42501 with a readable message, so the app gets a
-- real error instead of a silent no-op.
--
-- Also: a new message now bumps requests.updated_at in the database. The app
-- used to do this with the poster's own client, which requests_owner_update
-- rejects once a request is past 'submitted' — so a client replying to a
-- quote never moved their request up the admin inbox, and the error was
-- ignored.
--
-- Safe to re-run.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── INSERT: members can only create unassigned draft/submitted requests ─────
drop policy if exists "requests_insert_self" on public.requests;

create policy "requests_insert_self" on public.requests
  for insert with check (
    created_by = auth.uid()
    and (
      public.is_admin()
      or (
        status in ('draft', 'submitted')
        and assigned_to is null
        and organization_id is null
      )
    )
  );

-- ── UPDATE (and INSERT timestamps): column + transition rules ───────────────
-- RLS can't compare OLD and NEW, so the transition rules live in a trigger.
-- The existing requests_owner_update policy stays as the row-level gate.
create or replace function public.enforce_request_member_rules() returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- No JWT subject (service role, SQL editor, migrations) or an admin: the
  -- admin policies already govern these, nothing more to enforce here.
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- Never trust client timestamps: a forged future updated_at would pin a
    -- request to the top of the admin inbox with a permanently green SLA dot.
    new.created_at := now();
    new.updated_at := now();
    return new;
  end if;

  if new.id is distinct from old.id
     or new.created_by is distinct from old.created_by
     or new.assigned_to is distinct from old.assigned_to
     or new.organization_id is distinct from old.organization_id
     or new.created_at is distinct from old.created_at then
    raise exception using
      errcode = '42501',
      message = 'Only the MCS team can change who owns or handles a request.';
  end if;

  if new.status is distinct from old.status
     and not (
       (old.status = 'draft' and new.status = 'submitted')
       or (new.status = 'archived' and old.status not in ('archived', 'completed'))
     ) then
    raise exception using
      errcode = '42501',
      message = format('A request can''t be moved from %s to %s by its owner.', old.status, new.status);
  end if;

  if old.status <> 'draft' and (
       new.title is distinct from old.title
       or new.direction is distinct from old.direction
       or new.mode is distinct from old.mode
       or new.origin is distinct from old.origin
       or new.destination is distinct from old.destination
       or new.incoterm is distinct from old.incoterm
       or new.cargo_value_usd is distinct from old.cargo_value_usd
     ) then
    raise exception using
      errcode = '42501',
      message = 'Request details are locked once submitted. Message the MCS team to change them.';
  end if;

  return new;
end;
$$;

drop trigger if exists requests_enforce_member_rules on public.requests;

create trigger requests_enforce_member_rules
  before insert or update on public.requests
  for each row execute function public.enforce_request_member_rules();

-- ── Messages bump their request's updated_at ────────────────────────────────
-- SECURITY DEFINER so it works for every member regardless of the request's
-- status. Only updated_at changes, so enforce_request_member_rules passes it;
-- requests_touch then stamps now().
create or replace function public.bump_request_on_message() returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.requests set updated_at = now() where id = new.request_id;
  return new;
end;
$$;

revoke execute on function public.bump_request_on_message() from public, anon, authenticated;

drop trigger if exists messages_bump_request on public.messages;

create trigger messages_bump_request
  after insert on public.messages
  for each row execute function public.bump_request_on_message();
