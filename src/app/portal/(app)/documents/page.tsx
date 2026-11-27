import type { Metadata } from "next";
import Link from "next/link";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { NotConfigured } from "@/components/portal/NotConfigured";
import { listAllUserDocuments, type DocumentWithRequest } from "@/lib/data/documents.data";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildMetadata({ title: "Documents", description: "Documents and uploads.", path: "/portal/documents" }),
  robots: { index: false, follow: false },
};

/**
 * Global documents view — every file across every request the user can
 * see, newest first. RLS does the "only your docs" scoping at the DB
 * layer. Each row links to its file (short-lived signed URL) AND to the
 * parent request detail page so you can jump into context.
 */
export default async function DocumentsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto px-6 pt-10 pb-20 sm:px-10 sm:pt-16">
        <NotConfigured />
      </div>
    );
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return (
      <div className="mx-auto px-6 pt-10 pb-20 sm:px-10 sm:pt-16">
        <NotConfigured reason="Sign in to view your documents." />
      </div>
    );
  }

  const docs = await listAllUserDocuments(100);

  return (
    <div className="mx-auto flex max-w-content flex-col gap-6 px-6 pt-10 sm:px-10 sm:pt-14">
      <header className="flex flex-col gap-1.5">
        <span className="self-start rounded-pill border border-line bg-wash px-3 py-1.5 text-[10.5px] leading-none font-bold tracking-[0.14em] text-redink">
          DOCUMENTS
        </span>
        <h1 className="text-[length:clamp(30px,5vw,48px)] leading-[0.98] font-black tracking-[-0.03em]">
          Your files.
        </h1>
        <p className="max-w-[620px] text-[14px] leading-[1.55] font-normal text-mute">
          Everything you&apos;ve uploaded across every request, newest first. Click a file to open it; click the
          request name to jump to its thread. {docs.length} file{docs.length === 1 ? "" : "s"} in all.
        </p>
      </header>

      {docs.length === 0 ? (
        <EmptyState />
      ) : (
        <ul className="flex flex-col gap-2">
          {docs.map((doc) => (
            <li key={doc.id}>
              <DocRow doc={doc} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function DocRow({ doc }: { doc: DocumentWithRequest }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-3.5 transition-shadow duration-200 hover:shadow-[0_18px_40px_-28px_rgba(0,0,0,0.3)]">
      <div className="flex min-w-0 flex-col">
        <a
          href={`/api/portal/documents/${doc.id}/download`}
          target="_blank"
          rel="noopener noreferrer"
          className="truncate text-[14px] leading-tight font-extrabold text-ink no-underline hover:text-redink hover:underline"
        >
          {doc.filename}
        </a>
        <span className="mt-0.5 flex items-center gap-1.5 text-[11.5px] leading-tight font-medium text-mute">
          <span>{formatBytes(doc.size_bytes)}</span>
          <span aria-hidden="true">·</span>
          <span>
            {new Date(doc.uploaded_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
          </span>
          {doc.request_title && (
            <>
              <span aria-hidden="true">·</span>
              <Link
                href={`/portal/requests/${doc.request_id}`}
                className="truncate text-mute no-underline hover:text-redink hover:underline"
              >
                {doc.request_title}
              </Link>
            </>
          )}
        </span>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-start gap-3 rounded-card border border-dashed border-line bg-sunk/40 p-6">
      <span className="rounded-pill bg-wash px-2.5 py-1 text-[10.5px] font-bold text-redink">NO FILES YET</span>
      <p className="max-w-[460px] text-[13px] leading-[1.5] font-normal text-mute">
        Upload documents directly inside a request — commercial invoice, packing list, Bill of Lading, permits.
        They&apos;ll all show up here across every request for easy re-download.
      </p>
      <Link
        href="/portal/requests"
        className="mt-1 cursor-pointer text-[13px] leading-none font-bold text-redink underline underline-offset-[3px]"
      >
        Open your requests →
      </Link>
    </div>
  );
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
