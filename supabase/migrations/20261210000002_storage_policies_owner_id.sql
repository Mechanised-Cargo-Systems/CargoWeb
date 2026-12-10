-- ─────────────────────────────────────────────────────────────────────────────
-- 20261210000002_storage_policies_owner_id.sql
-- Moves the request-documents storage policies off the deprecated
-- `storage.objects.owner` column (AUDIT.md must-fix #4, policy half;
-- VERIFICATION.md finding S5).
--
-- Supabase Storage now records the uploader in `owner_id` (text) and keeps
-- `owner` (uuid) only for backward compatibility. `coalesce(owner_id,
-- owner::text)` reads the current column and falls back to the old one, so
-- this can't lock anyone out of files uploaded before `owner_id` was
-- populated: behaviour is identical today and keeps working once `owner` is
-- dropped.
--
-- Run in the Supabase SQL Editor (policies on storage.objects belong to the
-- storage admin role; a raw postgres connection may not be allowed to replace
-- them). After running, upload and delete one document in the portal to
-- confirm.
--
-- Safe to re-run.
-- ─────────────────────────────────────────────────────────────────────────────

drop policy if exists "storage_insert_request_documents" on storage.objects;

create policy "storage_insert_request_documents" on storage.objects
  for insert with check (
    bucket_id = 'request-documents'
    and public.is_request_member(((storage.foldername(name))[2])::uuid)
    and coalesce(owner_id, owner::text) = auth.uid()::text
  );

drop policy if exists "storage_delete_request_documents" on storage.objects;

create policy "storage_delete_request_documents" on storage.objects
  for delete using (
    bucket_id = 'request-documents'
    and (coalesce(owner_id, owner::text) = auth.uid()::text or public.is_admin())
  );
