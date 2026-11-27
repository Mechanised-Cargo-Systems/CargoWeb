"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { updateNotificationPrefs } from "@/app/portal/(app)/settings/actions";
import type { NotificationPrefs } from "@/lib/prefs";

/**
 * Notification preferences — toggle whether MCS emails you on request
 * status changes and new messages. In-app notifications (the bell) are
 * always on; this governs transactional email only.
 */
export function NotificationPrefsForm({ initial }: { initial: NotificationPrefs }) {
  const router = useRouter();
  const { addToast } = useToast();
  const [emailOnStatus, setEmailOnStatus] = useState(initial.emailOnStatus);
  const [emailOnMessage, setEmailOnMessage] = useState(initial.emailOnMessage);
  const [isPending, startTransition] = useTransition();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData();
    fd.set("emailOnStatus", emailOnStatus ? "true" : "false");
    fd.set("emailOnMessage", emailOnMessage ? "true" : "false");
    startTransition(async () => {
      const r = await updateNotificationPrefs(fd);
      if (!r.ok) {
        addToast({ variant: "error", message: r.error.message });
        return;
      }
      addToast({ variant: "success", message: "Preferences saved." });
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <PrefRow
        label="Email when my request's status changes"
        description="e.g. 'Submitted → In review' or 'Quoted → Confirmed'. Off = only in-app."
        checked={emailOnStatus}
        onChange={setEmailOnStatus}
        disabled={isPending}
      />
      <PrefRow
        label="Email when MCS replies to my request"
        description="A compact digest with the reply preview and a link to the thread. Off = only in-app."
        checked={emailOnMessage}
        onChange={setEmailOnMessage}
        disabled={isPending}
      />
      <Button type="submit" variant="primary" disabled={isPending} className="mt-1 self-start">
        {isPending ? "Saving…" : "Save preferences"}
      </Button>
      <p className="text-[11.5px] leading-[1.4] font-normal text-mute italic">
        In-app notifications (the bell at the bottom of every portal page) are always on — only email delivery is
        controlled here.
      </p>
    </form>
  );
}

function PrefRow({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-[12px] border border-line bg-sunk/50 p-3.5 transition-colors has-[:checked]:border-red has-[:checked]:bg-wash">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        className="mt-1 size-4 accent-red"
      />
      <div className="flex min-w-0 flex-col">
        <span className="text-[13.5px] leading-tight font-extrabold text-ink">{label}</span>
        <span className="mt-0.5 text-[12px] leading-[1.4] font-normal text-mute">{description}</span>
      </div>
    </label>
  );
}
