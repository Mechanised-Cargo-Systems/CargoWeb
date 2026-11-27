import type { Json } from "@/lib/supabase/types";

/**
 * Single place to encode what lives inside `profiles.dashboard_prefs` (JSON).
 * Lets widgets and server actions share one typed view of the blob without
 * every caller handling null/missing fields.
 *
 * Additive by design — new preferences get defaults via `withDefaults`, so
 * old profile rows don't need a migration when we add a toggle.
 */

export interface NotificationPrefs {
  /** Email me when my request's status changes. Default on. */
  emailOnStatus: boolean;
  /** Email me when an admin posts a message on my request. Default on. */
  emailOnMessage: boolean;
}

export interface DashboardPrefs {
  notifications: NotificationPrefs;
}

const DEFAULTS: DashboardPrefs = {
  notifications: {
    emailOnStatus: true,
    emailOnMessage: true,
  },
};

export function withDefaults(raw: Json | null | undefined): DashboardPrefs {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return DEFAULTS;
  const r = raw as Record<string, unknown>;
  const n = (r.notifications ?? {}) as Record<string, unknown>;
  return {
    notifications: {
      emailOnStatus: typeof n.emailOnStatus === "boolean" ? n.emailOnStatus : DEFAULTS.notifications.emailOnStatus,
      emailOnMessage: typeof n.emailOnMessage === "boolean" ? n.emailOnMessage : DEFAULTS.notifications.emailOnMessage,
    },
  };
}
