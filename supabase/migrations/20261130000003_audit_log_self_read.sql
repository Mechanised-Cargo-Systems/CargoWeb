-- ─────────────────────────────────────────────────────────────────────────────
-- 20261130000003_audit_log_self_read.sql
-- Tier 2 #26 — audit log viewer for users.
--
-- `audit_log` already has an admin-read policy (`audit_admin_read`). This
-- adds a second, additive policy letting a user read rows where THEY were
-- the actor — Postgres RLS policies for the same command OR together, so
-- this only widens access, never narrows the existing admin policy.
--
-- Does not touch writes: audit_log stays append-only via write_audit() per
-- 20261130000002_lock_audit_log_writes.sql.
-- ─────────────────────────────────────────────────────────────────────────────

create policy "audit_self_read" on public.audit_log
  for select using (actor_id = auth.uid());
