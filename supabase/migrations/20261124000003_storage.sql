-- ─────────────────────────────────────────────────────────────────────────────
-- 20261124000003_storage.sql
-- Supabase Storage bucket + RLS policies for request documents.
-- Objects live at the path `requests/<request_id>/<uuid>-<filename>`. The
-- policies use the first path segment after `requests/` as the request id
-- and defer to the same `is_request_member()` helper as the documents table,
-- so there's a single source of truth for "can you touch this file?".
-- ─────────────────────────────────────────────────────────────────────────────

-- Bucket itself — private. Objects are served via short-lived signed URLs
-- generated server-side; nothing is ever publicly listed.
insert into storage.buckets (id, name, public)
values ('request-documents', 'request-documents', false)
on conflict (id) do nothing;

-- Members can read objects under requests they belong to.
create policy "storage_read_request_documents" on storage.objects
  for select using (
    bucket_id = 'request-documents'
    and public.is_request_member(((storage.foldername(name))[2])::uuid)
  );

-- Members can upload into a request folder, the uploader is pinned to the
-- actor so an admin-only "who uploaded this?" is always answerable.
create policy "storage_insert_request_documents" on storage.objects
  for insert with check (
    bucket_id = 'request-documents'
    and public.is_request_member(((storage.foldername(name))[2])::uuid)
    and owner = auth.uid()
  );

-- Only the uploader (or an admin) can delete their own upload.
create policy "storage_delete_request_documents" on storage.objects
  for delete using (
    bucket_id = 'request-documents'
    and (owner = auth.uid() or public.is_admin())
  );
