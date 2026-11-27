"use client";

import { useState } from "react";
import Link from "next/link";
import { company, footerLinks } from "@/content/site";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { AnimatedField } from "../ui/AnimatedField";
import { CookiePreferencesLink } from "../consent/CookiePreferencesLink";

const MAILCHIMP_ACTION =
  "https://app.us19.list-manage.com/subscribe/post?u=e504830cbe1d11fa566fb2057&id=ff1aa516f8&f_id=00ba92e3f0";

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function Footer() {
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const error = touched && email && !isValidEmail(email) ? "Enter a valid email address." : "";

  return (
    <footer className="px-6 pb-[100px] sm:px-10 sm:pt-0 sm:pb-[100px]">
      <div className="mx-auto flex max-w-content flex-col gap-4">
        <Card as="div" tone="red" radius="lg" padding="xl" className="relative flex flex-wrap items-center justify-between gap-7 overflow-hidden">
          <AnimatedField tone="onRed" />
          <div className="relative z-1 flex max-w-[480px] flex-col gap-1.5">
            <h2 className="text-[length:clamp(24px,3.2vw,34px)] leading-[1.05] font-black tracking-tight">Subscribe to {company.shortName}&apos;s Newsletter</h2>
            <p className="text-base leading-[1.4] font-normal opacity-92">Moving the World, One Shipment at a Time.</p>
          </div>
          <form
            action={MAILCHIMP_ACTION}
            method="post"
            target="_blank"
            id="mc-embedded-subscribe-form"
            name="mc-embedded-subscribe-form"
            className="relative z-1 flex max-w-[440px] min-w-[min(280px,100%)] flex-1 flex-col"
            onSubmit={(e) => {
              if (!isValidEmail(email)) {
                e.preventDefault();
                setTouched(true);
              }
            }}
          >
            <div className="flex gap-2 rounded-[20px] bg-white/16 p-2">
              <input
                type="email"
                name="EMAIL"
                id="mce-EMAIL"
                required
                placeholder="Email address"
                className="min-w-0 flex-1 px-3 text-[15px] leading-none font-medium text-white placeholder:text-white/75 focus:outline-none"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched(true)}
                aria-label="Email address"
              />
              <Button type="submit" variant="inverse">
                Subscribe
              </Button>
            </div>
            {/* Mailchimp anti-bot honeypot — must stay empty and hidden */}
            <div aria-hidden="true" className="absolute -left-[5000px]">
              {/* Field name must be b_<u>_<id> from the form action, or Mailchimp ignores it. */}
              <input type="text" name="b_e504830cbe1d11fa566fb2057_ff1aa516f8" tabIndex={-1} defaultValue="" />
            </div>
          </form>
          {error && (
            <p className="mt-2.5 text-[13px] leading-[1.3] font-semibold text-white" role="alert">
              {error}
            </p>
          )}
        </Card>

        <div className="flex flex-wrap gap-2">
          {footerLinks.map((link) => (
            <Link key={link.id} href={link.href} className="rounded-xl border border-line bg-surface px-3.5 py-2 text-[13px] leading-none font-semibold text-ink no-underline transition-[border-color] duration-200 ease-[ease] hover:border-red">
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap justify-between gap-2 pt-2 text-[13px] leading-[1.4] font-medium text-mute">
          <span>
            © {new Date().getFullYear()} / {company.name} · <Link href="/terms" className="text-mute no-underline hover:text-redink hover:underline">Terms</Link>
            {" · "}
            <Link href="/privacy" className="text-mute no-underline hover:text-redink hover:underline">Privacy</Link>
            {" · "}
            <CookiePreferencesLink />
          </span>
          <span>
            {company.email} · {company.location}
          </span>
        </div>
      </div>
    </footer>
  );
}
