import type { RequestStatus } from "@/lib/supabase/types";

/**
 * Pure constants for request statuses + list buckets. Extracted from
 * `data/requests.ts` (which imports server-only `createClient`) so client
 * components can import these without dragging `next/headers` into the
 * browser bundle.
 *
 * If you catch yourself wanting to put a function here, think twice —
 * everything here must stay import-safe for both server and client.
 */

export const STATUS_LABELS: Record<RequestStatus, string> = {
  draft: "Draft",
  submitted: "Submitted",
  in_review: "In review",
  quoted: "Quoted",
  confirmed: "Confirmed",
  in_transit: "In transit",
  completed: "Completed",
  archived: "Archived",
};

export type RequestBucket = "active" | "draft" | "completed" | "archived" | "all";

/** Every status an admin can transition a request TO — all except "draft"
 *  (only the owner sees that). Shared between the admin action validator and
 *  the AdminControls status picker so the two can never diverge. */
export const ADMIN_STATUSES: readonly RequestStatus[] = [
  "submitted",
  "in_review",
  "quoted",
  "confirmed",
  "in_transit",
  "completed",
  "archived",
] as const;

export const BUCKET_LABELS: Record<RequestBucket, string> = {
  active: "Active",
  draft: "Drafts",
  completed: "Completed",
  archived: "Archived",
  all: "All",
};
