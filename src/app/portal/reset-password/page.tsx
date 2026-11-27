import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { NotConfigured } from "@/components/portal/NotConfigured";
import { ResetPasswordForm } from "@/components/portal/ResetPasswordForm";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildMetadata({
    title: "Reset password",
    description: "Pick a new password for your Mechanised Cargo Systems portal account.",
    path: "/portal/reset-password",
  }),
  robots: { index: false, follow: false },
};

/**
 * Password-reset landing. Reached after the user clicks the link in their
 * password-reset email → our /portal/auth/callback route processes the
 * recovery token and redirects here with a short-lived session established.
 *
 * If a user hits this URL without a session, we bounce to the sign-in
 * landing — there's nothing meaningful to do here without an identity.
 */
export default async function ResetPasswordPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto px-6 pt-10 pb-20 sm:px-10 sm:pt-16">
        <NotConfigured />
      </div>
    );
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    redirect("/portal?error=link_invalid");
  }

  return (
    <div className="mx-auto flex max-w-[480px] flex-col gap-4 px-6 pt-12 pb-20 sm:px-10 sm:pt-20">
      <span className="self-start rounded-pill border border-line bg-wash px-3 py-1.5 text-[11px] leading-none font-bold tracking-[0.12em] text-redink">
        RESET PASSWORD
      </span>
      <h1 className="text-[length:clamp(26px,4vw,38px)] leading-[1.05] font-black tracking-[-0.025em]">
        Set a new password.
      </h1>
      <p className="text-[14px] leading-[1.55] font-normal text-mute">
        You&apos;re signed in with a one-time recovery link for <b className="text-ink">{data.user.email}</b>. Pick a
        new password below — it&apos;ll be saved immediately and you&apos;ll go straight to the dashboard.
      </p>
      <div className="mt-2 rounded-panel border border-line bg-surface p-[clamp(20px,3vw,28px)]">
        <ResetPasswordForm />
      </div>
    </div>
  );
}
