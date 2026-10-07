"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { InputGroup } from "@/components/ui/InputGroup";
import { Button } from "@/components/ui/Button";
import { AnimatedField } from "@/components/ui/AnimatedField";

export function TrackingWidget() {
  const [value, setValue] = useState("");
  const router = useRouter();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    router.push(`/tracking?bl=${encodeURIComponent(trimmed)}`);
  };

  return (
    <section id="tracking-preview" className="px-6 pb-15 sm:px-[clamp(24px,5vw,56px)] sm:pt-0 sm:pb-20">
      <div className="relative mx-auto grid max-w-content gap-6 overflow-hidden rounded-panel border border-line bg-surface p-8 sm:grid-cols-[1fr_1.2fr] sm:items-center sm:p-9">
        <AnimatedField blob={false} />
        <div className="relative z-1 flex min-w-0 flex-col gap-2.5">
          <h2 className="text-[length:clamp(32px,5vw,48px)] leading-[0.98] font-black tracking-[-0.04em]">Where&apos;s my container?</h2>
          <p className="text-sm leading-[1.4] font-normal text-mute">
            Make sure to enter a valid Bill of Lading number.{" "}
            <a href="#faq-fair-usage" className="font-bold text-redink underline">
              Fair usage
            </a>
          </p>
        </div>
        <form onSubmit={handleSubmit} className="relative z-1 min-w-0">
          <InputGroup
            id="home-tracking-input"
            mono
            placeholder="e.g. MAEU240855"
            aria-label="Bill of Lading number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            action={
              <Button type="submit" variant="primary">
                Search →
              </Button>
            }
          />
        </form>
      </div>
    </section>
  );
}
