/**
 * Tier 2 #20/#27 — virus scanning for document uploads.
 *
 * Provider: Cloudmersive Virus Scan API. Chosen over VirusTotal because
 * VirusTotal's model shares submitted files across its partner intelligence
 * network — wrong fit for client commercial/customs paperwork. Chosen over
 * self-hosted ClamAV because this app is serverless on Vercel with no
 * persistent container to run a scanner daemon in; a hosted per-file API
 * call is the only option that doesn't require standing up separate
 * infrastructure. Cloudmersive states it does not retain scanned files.
 *
 * Deliberately scans BEFORE the file reaches Supabase Storage, not async
 * after landing there — a signed URL can be opened the moment a row exists,
 * so an after-the-fact scan still has a window where an infected file is
 * downloadable. Scanning first means a rejected file never gets a storage
 * object or a documents row at all.
 *
 * Fail-open, loudly, when unconfigured: matches this codebase's existing
 * convention for optional external integrations (ratelimit.ts, email.ts).
 * The alternative — fail closed and block every upload in production until
 * someone signs up for Cloudmersive — would silently break the documents
 * feature the moment this file shipped, over a provider decision that was
 * deliberately left open. Until CLOUDMERSIVE_API_KEY is set, uploads are
 * NOT actually protected by this control; the loud log/console.error is
 * there so that gap is visible rather than silent.
 */

const ENDPOINT = "https://api.cloudmersive.com/virus/scan/file";

export function isVirusScanConfigured(): boolean {
  return Boolean(process.env.CLOUDMERSIVE_API_KEY);
}

export interface ScanResult {
  /** true = safe to store, false = reject, null = scan didn't run (treat as allow). */
  clean: boolean | null;
  /** Present when clean === false; names the detected threat for the error message / logs. */
  threatName?: string;
}

let warned = false;
function warnUnconfigured() {
  if (warned) return;
  warned = true;
  const log = process.env.NODE_ENV === "production" ? console.error : console.warn;
  log(
    "[virusscan] CLOUDMERSIVE_API_KEY not set — uploads are being stored WITHOUT a malware scan. " +
    "Sign up at https://cloudmersive.com and set the env var to close this gap.",
  );
}

export async function scanFile(file: File): Promise<ScanResult> {
  const apiKey = process.env.CLOUDMERSIVE_API_KEY;
  if (!apiKey) {
    warnUnconfigured();
    return { clean: null };
  }

  try {
    const body = new FormData();
    body.append("inputFile", file, file.name);
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { Apikey: apiKey },
      body,
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      console.error("[virusscan] API returned", res.status, "— allowing upload (fail-open on provider error).");
      return { clean: null };
    }
    const json = (await res.json()) as { CleanResult?: boolean; FoundViruses?: { VirusName?: string }[] | null };
    if (json.CleanResult === false) {
      const threatName = json.FoundViruses?.[0]?.VirusName ?? "unknown threat";
      return { clean: false, threatName };
    }
    return { clean: true };
  } catch (error) {
    // Network hiccup / timeout against a third party should never be the
    // reason a legitimate upload fails — log it, let the upload proceed.
    console.error("[virusscan] scan request failed — allowing upload (fail-open):", error);
    return { clean: null };
  }
}
