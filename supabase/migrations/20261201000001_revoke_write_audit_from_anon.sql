-- ─────────────────────────────────────────────────────────────────────────────
-- 20261201000001_revoke_write_audit_from_anon.sql
-- Closes an audit-trail integrity hole opened by 20261130000001_fix_role_grants.
--
-- That migration's broad `grant all on all routines in schema public to anon,
-- authenticated` re-granted EXECUTE on public.write_audit() to `anon`. The
-- lockdown migration (20261130000002) only re-revoked table DML on audit_log,
-- not the FUNCTION grant — so anyone holding the public anon key could call
-- POST /rest/v1/rpc/write_audit and forge or spam audit_log rows under any
-- actor (write_audit is SECURITY DEFINER and stamps actor_id = auth.uid(),
-- which is null for anon → forged "system" entries).
--
-- write_audit must be callable by authenticated users only (that is the single
-- legitimate write path to the append-only audit_log, per 20261124000001).
--
-- Safe to re-run.
-- ─────────────────────────────────────────────────────────────────────────────

revoke execute on function public.write_audit(text, text, text, jsonb) from anon, public;
grant execute on function public.write_audit(text, text, text, jsonb) to authenticated;
