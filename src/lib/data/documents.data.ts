import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";

/**
 * Typed data access for request documents. Lists always run through the user's
 * authenticated client so RLS enforces who sees what — the `is_request_member`
 * policy from the schema takes care of the per-row gate; this module is a
 * dumb typed wrapper.
 *
 * Note the filename — `documents.data.ts` (not just `documents.ts`) — so it
 * doesn't collide with the existing public-site `src/lib/documents.ts` that
 * powers the HS-code checklist tool.
 */

export type DocumentRow = Database["public"]["Tables"]["documents"]["Row"];
export type MessageRow = Database["public"]["Tables"]["messages"]["Row"];

export async function listDocuments(requestId: string): Promise<DocumentRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("request_id", requestId)
    .order("uploaded_at", { ascending: false });
  if (error) {
    console.error("[data.documents.list]", error.message);
    return [];
  }
  return data ?? [];
}

export interface DocumentWithRequest extends DocumentRow {
  request_title: string | null;
  request_status: string | null;
}

/**
 * Every document across every request the viewer can see. Joined to the
 * parent request's title + status so the list page can surface "which
 * request did this come from". RLS keeps the join honest — the document
 * policy resolves to `is_request_member()`, so documents on requests the
 * user doesn't own are filtered server-side.
 */
export async function listAllUserDocuments(limit = 100): Promise<DocumentWithRequest[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .select("*, requests(title, status)")
    .order("uploaded_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("[data.documents.listAll]", error.message);
    return [];
  }
  return (data ?? []).map((row) => {
    const { requests: parent, ...doc } = row as typeof row & {
      requests: { title: string; status: string } | null;
    };
    return {
      ...doc,
      request_title: parent?.title ?? null,
      request_status: parent?.status ?? null,
    } as DocumentWithRequest;
  });
}

export async function listMessages(requestId: string): Promise<MessageRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .eq("request_id", requestId)
    .order("created_at", { ascending: true });
  if (error) {
    console.error("[data.messages.list]", error.message);
    return [];
  }
  return data ?? [];
}

