"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { postJson, ApiError } from "@/lib/fetchJson";
import { company } from "@/content/site";

const TOPICS = ["Quote", "Existing shipment", "Customs question", "Other"];

type Status = "idle" | "submitting" | "sent" | "error";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    setErrorMessage(null);
    try {
      await postJson("/api/contact", { name, email, topic, message }, { fallbackError: "Couldn't send your message." });
      setStatus("sent");
      setName("");
      setEmail("");
      setMessage("");
    } catch (error) {
      setStatus("error");
      setErrorMessage(error instanceof ApiError ? error.message : "Couldn't send your message. Try again.");
    }
  }

  return (
    <form className="flex flex-col gap-4 rounded-panel border border-line bg-surface p-[clamp(20px,3vw,28px)]" onSubmit={handleSubmit}>
      <span className="text-[22px] leading-[1.2] font-extrabold">Send a message</span>
      {status === "sent" && <p className="rounded-2xl border border-red bg-wash px-[18px] py-3.5 text-[14.5px] leading-normal font-semibold text-redink">Message sent — we&apos;ll reply by email shortly.</p>}
      {status === "error" && errorMessage && (
        <p className="rounded-[14px] bg-wash px-4 py-[11px] text-[13px] leading-[1.3] font-semibold text-redink">
          {errorMessage}{" "}
          {/* Never strand the user: the typed message survives into their mail client. */}
          <a
            className="underline underline-offset-2"
            href={`mailto:${company.email}?subject=${encodeURIComponent(`Contact form: ${topic}${name ? ` — ${name}` : ""}`)}&body=${encodeURIComponent(message)}`}
          >
            Or email us directly →
          </a>
        </p>
      )}
      <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
        <input
          className="box-border w-full rounded-2xl border border-line bg-sunk px-4 py-3.5 text-[15px] leading-none font-medium text-ink placeholder:text-mute focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          type="email"
          className="box-border w-full rounded-2xl border border-line bg-sunk px-4 py-3.5 text-[15px] leading-none font-medium text-ink placeholder:text-mute focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {TOPICS.map((t) => (
          <button
            key={t}
            type="button"
            className="cursor-pointer rounded-[14px] border border-line px-3.5 py-[9px] text-[13.5px] leading-none font-semibold text-ink data-[selected=true]:border-red data-[selected=true]:bg-red data-[selected=true]:text-white"
            data-selected={topic === t}
            onClick={() => setTopic(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <textarea
        className="box-border min-h-24 w-full resize-y rounded-2xl border border-line bg-sunk px-4 py-3.5 text-[15px] leading-normal font-medium text-ink placeholder:text-mute focus:border-red focus:shadow-[0_0_0_4px_var(--wash2)] focus:outline-none"
        placeholder="How can we help?"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        required
      />
      <Button type="submit" variant="primary" className="self-start" disabled={status === "submitting"}>
        {status === "submitting" ? "Sending…" : "Send message →"}
      </Button>
    </form>
  );
}
