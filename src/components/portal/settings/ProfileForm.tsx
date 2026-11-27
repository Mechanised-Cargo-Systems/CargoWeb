"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { updateProfile } from "@/app/portal/(app)/settings/actions";

export interface ProfileFormValues {
  displayName: string;
  phone: string;
  company: string;
  email: string;
}

export function ProfileForm({ initial }: { initial: ProfileFormValues }) {
  const router = useRouter();
  const { addToast } = useToast();
  const [displayName, setDisplayName] = useState(initial.displayName);
  const [phone, setPhone] = useState(initial.phone);
  const [company, setCompany] = useState(initial.company);
  const [isPending, startTransition] = useTransition();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData();
    fd.set("displayName", displayName.trim());
    fd.set("phone", phone.trim());
    fd.set("company", company.trim());
    startTransition(async () => {
      const r = await updateProfile(fd);
      if (!r.ok) {
        addToast({ variant: "error", message: r.error.message });
        return;
      }
      addToast({ variant: "success", message: "Profile saved." });
      router.refresh();
    });
  }

  const FIELD =
    "rounded-input border border-line bg-sunk px-4 py-3 text-[14.5px] leading-none font-medium text-ink placeholder:text-mute focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none disabled:opacity-60";
  const LABEL = "text-[11px] leading-none font-bold tracking-[0.08em] text-mute";

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>EMAIL (ACCOUNT)</span>
        <input className={FIELD + " opacity-70"} value={initial.email} disabled readOnly />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className={LABEL}>DISPLAY NAME</span>
        <input className={FIELD} value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={120} disabled={isPending} />
      </label>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>PHONE</span>
          <input className={FIELD} value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={40} disabled={isPending} placeholder="e.g. +255 …" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>COMPANY</span>
          <input className={FIELD} value={company} onChange={(e) => setCompany(e.target.value)} maxLength={200} disabled={isPending} />
        </label>
      </div>
      <Button type="submit" variant="primary" disabled={isPending} className="self-start">
        {isPending ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}
