import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { NotConfigured } from "@/components/portal/NotConfigured";
import { ProfileForm } from "@/components/portal/settings/ProfileForm";
import { NotificationPrefsForm } from "@/components/portal/settings/NotificationPrefsForm";
import { EmailChangeForm } from "@/components/portal/settings/EmailChangeForm";
import { SecuritySection } from "@/components/portal/settings/SecuritySection";
import { ActivityLog } from "@/components/portal/settings/ActivityLog";
import { DangerZone } from "@/components/portal/settings/DangerZone";
import { withDefaults } from "@/lib/prefs";
import { buildMetadata } from "@/lib/seo";
import { listMyAuditLog } from "@/lib/data/audit";

export const metadata: Metadata = {
  ...buildMetadata({
    title: "Settings",
    description: "Profile, data export, and account controls.",
    path: "/portal/settings",
  }),
  robots: { index: false, follow: false },
};

export default async function SettingsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto px-6 pt-10 pb-20 sm:px-10 sm:pt-16">
        <NotConfigured />
      </div>
    );
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/portal");

  const [{ data: profile }, activity] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userData.user.id).maybeSingle(),
    listMyAuditLog(50),
  ]);

  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-8 px-6 pt-10 sm:px-10 sm:pt-14">
      <header className="flex flex-col gap-1.5">
        <span className="self-start rounded-pill border border-line bg-wash px-3 py-1.5 text-[10.5px] leading-none font-bold tracking-[0.14em] text-redink">
          SETTINGS
        </span>
        <h1 className="text-[length:clamp(30px,5vw,44px)] leading-[0.98] font-black tracking-[-0.03em]">
          Account & data.
        </h1>
        <p className="text-[14px] leading-[1.55] font-normal text-mute">
          Manage your profile, account email, notification preferences, and data-export or account-delete
          controls.
        </p>
      </header>

      <section className="flex flex-col gap-3 rounded-panel border border-line bg-surface p-[clamp(20px,3vw,28px)]">
        <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute">PROFILE</span>
        <ProfileForm
          initial={{
            email: userData.user.email ?? "",
            displayName: profile?.display_name ?? "",
            phone: profile?.phone ?? "",
            company: profile?.company ?? "",
          }}
        />
        {profile?.terms_accepted_at && (
          <p className="mt-2 border-t border-line pt-3 text-[11.5px] leading-[1.4] font-medium text-mute">
            Terms accepted on{" "}
            {new Date(profile.terms_accepted_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}.
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-panel border border-line bg-surface p-[clamp(20px,3vw,28px)]">
        <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute">ACCOUNT EMAIL</span>
        <EmailChangeForm currentEmail={userData.user.email ?? ""} />
      </section>

      <section className="flex flex-col gap-3 rounded-panel border border-line bg-surface p-[clamp(20px,3vw,28px)]">
        <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute">NOTIFICATIONS</span>
        <NotificationPrefsForm initial={withDefaults(profile?.dashboard_prefs ?? null).notifications} />
      </section>

      <section className="flex flex-col gap-3 rounded-panel border border-line bg-surface p-[clamp(20px,3vw,28px)]">
        <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute">SECURITY</span>
        <SecuritySection />
      </section>

      <section className="flex flex-col gap-3 rounded-panel border border-line bg-surface p-[clamp(20px,3vw,28px)]">
        <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-mute">
          RECENT ACTIVITY · LAST {activity.length}
        </span>
        <ActivityLog entries={activity} />
      </section>

      <DangerZone />
    </div>
  );
}
