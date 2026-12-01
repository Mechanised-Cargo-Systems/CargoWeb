import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/portal/requests/StatusPill";
import { BriefEditor } from "@/components/portal/requests/BriefEditor";
import { DocumentsPanel, type DocumentItem } from "@/components/portal/requests/DocumentsPanel";
import { MessagesThread, type MessageItem } from "@/components/portal/requests/MessagesThread";
import { getRequest } from "@/lib/data/requests";
import { listDocuments, listMessages } from "@/lib/data/documents.data";
import { currentUserIsAdmin, emailFor } from "@/lib/data/admin";
import { getCachedUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { NotConfigured } from "@/components/portal/NotConfigured";
import { AdminControls } from "@/components/portal/admin/AdminControls";
import { submitDraft, archiveRequest } from "@/app/portal/(app)/requests/actions";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildMetadata({ title: "Request", description: "A single cargo request.", path: "/portal/requests" }),
  robots: { index: false, follow: false },
};

/**
 * Request detail page. The three surfaces — TipTap brief editor, document
 * upload + viewer, messages thread — fetch their per-request data in
 * parallel; signed URLs for documents are built server-side so the browser
 * never sees the private storage keys.
 */
export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto px-6 pt-10 pb-20 sm:px-10 sm:pt-16">
        <NotConfigured />
      </div>
    );
  }

  const { id } = await params;

  // Fetch everything the detail page needs in one parallel round-trip —
  // including the request itself (docs/messages for a nonexistent id just come
  // back empty under RLS, so there's no harm starting them before the
  // notFound() check).
  const [request, user, docs, messages, isAdmin] = await Promise.all([
    getRequest(id),
    getCachedUser(),
    listDocuments(id),
    listMessages(id),
    currentUserIsAdmin(),
  ]);
  if (!request) notFound();
  const currentUserId = user?.id ?? "";
  const claimedEmail = request.assigned_to ? await emailFor(request.assigned_to) : null;

  // Each document's download goes through our own stable route
  // (/api/portal/documents/[id]/download), which generates a fresh signed URL
  // on every click. That means no SSR cost here for signing, and links
  // never go stale in tabs left open past the 10-min signed-URL window.
  const documentItems: DocumentItem[] = docs.map((d) => ({
    id: d.id,
    filename: d.filename,
    mimeType: d.mime_type,
    sizeBytes: d.size_bytes,
    uploadedAt: d.uploaded_at,
  }));

  const messageItems: MessageItem[] = messages.map((m) => ({
    id: m.id,
    body_html: m.body_html,
    author_id: m.author_id,
    created_at: m.created_at,
    is_internal: m.is_internal,
    parent_id: m.parent_id,
  }));

  const metaRows: Array<[string, string | null]> = [
    ["Direction", request.direction ?? "—"],
    ["Mode", request.mode ?? "—"],
    ["Origin", request.origin ?? "—"],
    ["Destination", request.destination ?? "—"],
    ["Incoterm", request.incoterm ?? "—"],
    ["Cargo value (USD)", request.cargo_value_usd !== null ? `$${Number(request.cargo_value_usd).toLocaleString()}` : "—"],
    ["Created", new Date(request.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })],
    ["Last update", new Date(request.updated_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })],
  ];

  return (
    <div className="mx-auto flex max-w-content flex-col gap-5 px-6 pt-10 sm:px-10 sm:pt-14">
      <nav aria-label="Breadcrumb" className="text-[12.5px] leading-none font-medium text-mute">
        <Link href="/portal/requests" className="text-mute no-underline hover:text-redink">
          Requests
        </Link>{" "}
        / <b className="text-ink">{truncate(request.title, 60)}</b>
      </nav>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <StatusPill status={request.status} size="m" />
          <h1 className="max-w-[720px] text-[length:clamp(26px,4vw,38px)] leading-[1.1] font-black tracking-[-0.025em]">
            {request.title}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {request.status === "draft" && (
            <form action={submitForm(submitDraft, request.id)}>
              <Button type="submit" variant="primary">Submit to ops</Button>
            </form>
          )}
          {!["archived", "completed"].includes(request.status) && (
            <form action={submitForm(archiveRequest, request.id)}>
              <Button type="submit" variant="secondary">Archive</Button>
            </form>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 min-[960px]:grid-cols-[1fr_280px]">
        <div className="flex flex-col gap-4">
          <BriefEditor requestId={request.id} initialHtml={request.cargo_summary ?? ""} />
          <DocumentsPanel requestId={request.id} initial={documentItems} />
          <MessagesThread
            requestId={request.id}
            currentUserId={currentUserId}
            isAdmin={isAdmin}
            initial={messageItems}
          />
        </div>

        <aside className="flex flex-col gap-4">
          {isAdmin && (
            <AdminControls
              requestId={request.id}
              currentStatus={request.status}
              isClaimed={request.assigned_to !== null}
              claimedByMe={request.assigned_to === currentUserId}
              claimedEmail={claimedEmail}
            />
          )}
          <div className="rounded-card border border-line bg-surface p-5">
            <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute">DETAILS</span>
            <ul className="mt-3 flex flex-col gap-2 text-[12.5px] leading-tight">
              {metaRows.map(([k, v]) => (
                <li key={k} className="flex items-center justify-between gap-2 border-t border-line pt-2 first:border-none first:pt-0">
                  <span className="font-medium text-mute">{k}</span>
                  <span className="truncate text-right font-bold text-ink">{v}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

/**
 * Tiny helper so the form's `action` prop still takes one FormData arg but
 * the id gets injected without plumbing it through every caller.
 */
function submitForm(
  action: (fd: FormData) => Promise<unknown>,
  id: string,
): (fd: FormData) => Promise<void> {
  return async (fd) => {
    "use server";
    fd.set("id", id);
    await action(fd);
  };
}

function truncate(s: string, n: number): string {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}
