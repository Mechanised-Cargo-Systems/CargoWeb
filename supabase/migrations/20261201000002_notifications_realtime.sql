-- ─────────────────────────────────────────────────────────────────────────────
-- 20261201000002_notifications_realtime.sql
-- Adds public.notifications to the Supabase Realtime publication.
--
-- The NotificationBell subscribes to postgres_changes on `notifications`
-- (src/components/portal/NotificationBell.tsx) for live unread updates, but no
-- migration ever added the table to the `supabase_realtime` publication — it
-- was only ever a manual "enable Replication in the dashboard" step in a deploy
-- doc, so on any environment where that click was missed the bell silently
-- never ticks until a full page reload. Doing it in a migration makes it part
-- of the schema, not tribal knowledge.
--
-- Idempotent: only adds the table if it isn't already a member.
-- ─────────────────────────────────────────────────────────────────────────────

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    execute 'alter publication supabase_realtime add table public.notifications';
  end if;
end
$$;
