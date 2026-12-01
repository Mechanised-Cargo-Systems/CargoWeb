-- ─────────────────────────────────────────────────────────────────────────────
-- 20261201000004_messages_realtime.sql
-- Add public.messages to the Supabase Realtime publication so the request
-- thread updates live (the other party's replies appear without a refresh).
--
-- Realtime postgres_changes evaluates each subscriber's RLS SELECT policy, so
-- the existing messages_member_read policy still applies: a non-admin never
-- receives an internal-note INSERT (is_internal rows are hidden from them at
-- the DB layer), and only members of the request receive its messages.
--
-- Idempotent.
-- ─────────────────────────────────────────────────────────────────────────────

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    execute 'alter publication supabase_realtime add table public.messages';
  end if;
end
$$;
