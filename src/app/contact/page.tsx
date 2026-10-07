import type { Metadata } from "next";
import { QuickContactCards } from "@/components/contact/QuickContactCards";
import { ContactForm } from "@/components/contact/ContactForm";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Contact",
  description:
    "Talk to a person — email our sea operations team, book a call, or send a message about a quote, an existing shipment, or a customs question.",
  path: "/contact",
  keywords: ["contact freight forwarder Tanzania", "customs clearance enquiry"],
  ogImage: { title: "Talk to a Person.", tag: "CONTACT" },
});

export default function ContactPage() {
  return (
    <div className="mx-auto flex max-w-content flex-col gap-5 px-6 pt-[130px] pb-20 sm:px-[clamp(24px,5vw,56px)] sm:pt-[130px] sm:pb-[90px]">
      <h1 className="text-[length:clamp(44px,6vw,60px)] leading-[0.98] font-black tracking-[-0.045em]">Talk to a person.</h1>
      <QuickContactCards />
      <div className="max-w-[640px]">
        <ContactForm />
      </div>
    </div>
  );
}
