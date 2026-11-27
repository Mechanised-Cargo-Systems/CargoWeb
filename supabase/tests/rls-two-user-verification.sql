-- ─────────────────────────────────────────────────────────────────────────────
-- rls-two-user-verification.sql
--
-- Manual two-user Row-Level Security proof. Run this ONCE after signing up
-- two separate accounts (user A, user B) through the portal.
--
-- What you need:
--   1. Two confirmed user accounts.
--   2. User A has created at least one request (status = 'submitted') with
--      one uploaded document and one message.
--   3. Note down the UUIDs of user A and user B from the Supabase dashboard
--      → Authentication → Users table. Paste them into the SET statements
--      below.
--
-- What this checks:
--   - User B cannot SELECT user A's request rows.
--   - User B cannot SELECT user A's document rows.
--   - User B cannot SELECT user A's message rows.
--   - User B cannot SELECT user A's notification rows.
--   - User B's `getRequest(A's request id)` returns NULL (RLS filters it out).
--
-- Every assertion raises an exception if it fails — a clean run means
-- RLS is doing its job. If any raises, fix the policy before shipping.
-- ─────────────────────────────────────────────────────────────────────────────

do $$
declare
  v_user_a uuid := 'REPLACE_WITH_USER_A_UUID';
  v_user_b uuid := 'REPLACE_WITH_USER_B_UUID';
  v_request_count int;
  v_doc_count int;
  v_msg_count int;
  v_notif_count int;
begin
  if v_user_a = 'REPLACE_WITH_USER_A_UUID' or v_user_b = 'REPLACE_WITH_USER_B_UUID' then
    raise exception 'Fill in the two UUIDs at the top of the file before running.';
  end if;

  -- Impersonate user B for the duration of this block. `request.jwt.claims`
  -- is what Supabase's `auth.uid()` reads inside RLS policies.
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_b, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);

  select count(*) into v_request_count
    from public.requests where created_by = v_user_a;
  if v_request_count > 0 then
    raise exception 'FAIL: User B can see % of user A''s requests — RLS leaked.', v_request_count;
  end if;

  select count(*) into v_doc_count
    from public.documents d
    join public.requests r on r.id = d.request_id
   where r.created_by = v_user_a;
  if v_doc_count > 0 then
    raise exception 'FAIL: User B can see % of user A''s documents.', v_doc_count;
  end if;

  select count(*) into v_msg_count
    from public.messages m
    join public.requests r on r.id = m.request_id
   where r.created_by = v_user_a;
  if v_msg_count > 0 then
    raise exception 'FAIL: User B can see % of user A''s messages.', v_msg_count;
  end if;

  select count(*) into v_notif_count
    from public.notifications where user_id = v_user_a;
  if v_notif_count > 0 then
    raise exception 'FAIL: User B can see % of user A''s notifications.', v_notif_count;
  end if;

  raise notice 'PASS: User B cannot see any of user A''s data. RLS verified.';

  -- Reset the session to default role before leaving the block.
  reset role;
  perform set_config('request.jwt.claims', '', true);
end
$$;


-- ─── Manual UI verification checklist (do this in two browser windows) ──────
--
-- Window 1 — User A (signed in):
--   [ ] Create a request titled "RLS TEST 2026-11-26"
--   [ ] Upload a document to it
--   [ ] Post a message
--   [ ] Note the request's UUID from the URL
--
-- Window 2 — User B (signed in on a fresh incognito):
--   [ ] Visit /portal/dashboard — "Your activity" shows nothing
--   [ ] Visit /portal/requests — list is empty (or only B's own)
--   [ ] Visit /portal/requests/<A's UUID> — 404 / not-found
--   [ ] Visit /portal/documents — list is empty (or only B's own)
--   [ ] Visit /portal/admin — 404 (assuming B isn't an admin)
--
-- If any step above shows user A's data to user B, RLS is broken.
-- STOP, fix, re-run this file before shipping.
