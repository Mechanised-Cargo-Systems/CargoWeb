import { NextResponse, type NextRequest } from "next/server";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

// Auth-gated and per-user — must never be cached by the edge or the browser.
// Next already treats this as dynamic (cookies), but we belt-and-suspenders.
export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * Stable document download URL. The browser links to this route (never
 * expires from the user's perspective); we authenticate the request, look up
 * the storage path, mint a fresh 60-second signed URL, and 302 to it.
 *
 * This solves the "signed URL silently expired after 10 minutes" UX dead-end
 * from the earlier design — links in a stale tab still work because the
 * redirect regenerates the URL on each click.
 *
 * Authz: RLS on `documents` ensures a user only reads rows for requests
 * they're a member of. If someone types another user's document UUID into
 * this route, the query returns null and we 404 — we never check "is this
 * your document" in app code; the DB does.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Portal not configured." }, { status: 503 });
  }

  const { id } = await params;
  // Minimal input validation — bogus ids short-circuit before the DB.
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid document id." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    // Preserve the attempted document so sign-in bounces back here.
    const signIn = request.nextUrl.clone();
    signIn.pathname = "/portal";
    signIn.searchParams.set("next", `/api/portal/documents/${id}/download`);
    return NextResponse.redirect(signIn);
  }

  const { data: doc, error } = await supabase
    .from("documents")
    .select("storage_path, filename, mime_type")
    .eq("id", id)
    .maybeSingle();
  if (error || !doc) {
    // Could be "doesn't exist" OR "RLS hid it from this user" — same answer
    // either way, don't leak the distinction.
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  // Generate fresh 60-second signed URL — long enough for the browser to
  // follow the redirect, short enough that leaking the final URL is
  // essentially harmless.
  const { data: signed, error: signError } = await supabase.storage
    .from("request-documents")
    .createSignedUrl(doc.storage_path, 60);
  if (signError || !signed?.signedUrl) {
    console.error("[api.documents.download] sign failed:", signError?.message);
    return NextResponse.json({ error: "Download failed. Try again." }, { status: 500 });
  }

  // 302 redirect with explicit no-store so neither the browser nor any
  // intermediate caches hold onto the short-lived signed URL.
  const res = NextResponse.redirect(signed.signedUrl);
  res.headers.set("Cache-Control", "private, no-store, max-age=0");
  return res;
}
