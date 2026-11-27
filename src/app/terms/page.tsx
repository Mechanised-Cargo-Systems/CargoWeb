import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { company, baseURL } from "@/content/site";

export const metadata: Metadata = buildMetadata({
  title: "Terms of Service",
  description: `The terms under which ${company.name} provides its services, website, and client portal.`,
  path: "/terms",
});

// Last-updated date is encoded here so a search engine sees a real date
// in the rendered HTML (rather than today-on-every-render, which looks
// like spam to crawlers and lies to users). Bump this when materially
// revising the terms below.
const LAST_UPDATED = "26 November 2026";
const EFFECTIVE = "26 November 2026";

export default function TermsPage() {
  return (
    <article className="mx-auto flex max-w-[800px] flex-col gap-6 px-6 pt-[120px] pb-20 sm:px-10 sm:pt-[130px] sm:pb-[90px]">
      <header className="flex flex-col gap-2">
        <span className="self-start rounded-pill border border-line bg-wash px-3 py-1.5 text-[10.5px] leading-none font-bold tracking-[0.14em] text-redink">
          LEGAL
        </span>
        <h1 className="text-[length:clamp(32px,5vw,52px)] leading-[0.98] font-black tracking-[-0.03em]">
          Terms of Service
        </h1>
        <p className="text-[14px] leading-[1.55] font-normal text-mute">
          Effective <b className="text-ink">{EFFECTIVE}</b> · Last updated <b className="text-ink">{LAST_UPDATED}</b>
        </p>
      </header>

      <Prose>
        <p>
          These Terms of Service (<b>Terms</b>) govern your access to and use of {company.name}&apos;s website at{" "}
          <Link href={baseURL}>{baseURL.replace(/^https?:\/\//, "")}</Link>, the client portal, and any related
          services we provide (together, the <b>Services</b>). By creating an account or submitting a request, you
          agree to these Terms.
        </p>
        <p>
          We&apos;re a Tanzania-registered freight forwarder and customs clearance operator. The Services connect
          you with our ops team; they don&apos;t replace your relationship with the carriers, customs authorities,
          or other service providers in your supply chain.
        </p>

        <H2>1. Who may use the Services</H2>
        <p>
          You may use the Services if you are at least 18 years old and able to form a binding contract under
          Tanzanian law or the law of your jurisdiction. If you&apos;re using the Services on behalf of a company
          or other legal entity, you confirm that you have authority to bind that entity to these Terms.
        </p>
        <p>
          You&apos;re responsible for keeping your account credentials confidential, for all activity under your
          account, and for notifying us promptly if you suspect unauthorised access.
        </p>

        <H2>2. The Services</H2>
        <p>
          Through the portal you can submit cargo requests, upload supporting documents, exchange messages with
          our team, and view indicative calculators (CBM, container fit, chargeable weight, duty estimator, and
          others). The operational-data widgets (weather, markets, port congestion, border status) draw from
          third-party sources and are provided <b>for planning purposes only</b>.
        </p>
        <p>
          Nothing in the Services constitutes a binding quote, freight contract, customs clearance, financial
          advice, or legal advice. Formal quotes and bookings are confirmed by our team in writing before any
          service is performed.
        </p>

        <H2>3. Your content</H2>
        <p>
          You retain ownership of everything you submit — requests, documents, messages, profile information
          (collectively, <b>Your Content</b>). By submitting Your Content you grant us a non-exclusive licence
          to host, display, process, and transmit it solely to deliver the Services to you and to perform
          related services (e.g. clearing cargo on your behalf with the Tanzania Revenue Authority or carriers).
        </p>
        <p>
          You confirm that you have the right to submit Your Content and that doing so does not violate any law
          or any third party&apos;s rights. You&apos;re solely responsible for the accuracy of commercial
          invoices, HS classifications, declared values, and any other information you supply for customs or
          regulatory purposes.
        </p>

        <H2>4. Acceptable use</H2>
        <p>You agree not to:</p>
        <ul>
          <li>Submit false, misleading, or fraudulent information;</li>
          <li>Use the Services to move goods that are prohibited or restricted under Tanzanian law or the law of
            the origin / destination;</li>
          <li>Attempt to access another user&apos;s account, data, or documents;</li>
          <li>Probe, scan, or test the vulnerability of the Services except under a written security-research
            agreement with us;</li>
          <li>Interfere with the Services, introduce malicious code, or circumvent rate limits;</li>
          <li>Scrape or bulk-download operational data widgets for redistribution.</li>
        </ul>

        <H2>5. Fees and payment</H2>
        <p>
          Use of the portal itself is free. Freight, customs clearance, and other operational services are
          invoiced per confirmed quote. Payment terms are stated on the quote; standard terms are 14 days from
          invoice unless we&apos;ve agreed otherwise in writing.
        </p>

        <H2>6. Third-party services and data</H2>
        <p>
          The Services integrate several third parties (Supabase for hosting, Mailtrap for email delivery,
          Mapbox for maps, Open-Meteo for weather, Nager.Date for public holidays, AIS Stream for vessel data,
          and others). Their respective terms and privacy policies apply to data they process. We don&apos;t
          control their uptime or accuracy; where their output drives a widget, we label the freshness and the
          source.
        </p>

        <H2>7. Disclaimers</H2>
        <p>
          The Services are provided <b>as is</b> and <b>as available</b>. We don&apos;t warrant that the
          operational data is accurate, complete, or current; that the Services will be uninterrupted or
          error-free; or that any specific outcome will result from using the Services. Decisions you make
          based on the Services are made at your own risk.
        </p>
        <p>
          Indicative rates, transit times, duty estimates, and documentation checklists are planning aids only.
          Binding figures are those confirmed by our team at booking, by the relevant customs authority at
          clearance, or by the carrier in the transport document.
        </p>

        <H2>8. Limitation of liability</H2>
        <p>
          To the fullest extent permitted by law, {company.name} is not liable for indirect, incidental,
          special, consequential, or exemplary damages, or any loss of profits, revenues, data, or business
          opportunity, arising from or in connection with your use of the Services.
        </p>
        <p>
          Our total liability to you for any claim arising out of the Services is limited to the greater of
          (a) the fees you&apos;ve paid us in the three months preceding the event giving rise to the claim,
          or (b) USD 500.
        </p>
        <p>
          Nothing in these Terms limits any liability that cannot be excluded or limited under Tanzanian law.
        </p>

        <H2>9. Suspension and termination</H2>
        <p>
          We may suspend or terminate your access to the Services (with or without notice, at our reasonable
          discretion) if you breach these Terms or if continued access poses a risk to us, to other users,
          or to third parties. You may stop using the Services at any time; the account-delete control in
          Settings removes your profile, requests, messages, and uploaded documents.
        </p>

        <H2>10. Changes to these Terms</H2>
        <p>
          We may update these Terms from time to time. When we do, we&apos;ll bump the &quot;Last updated&quot;
          date at the top of this page and, for material changes, notify you by email or in the portal at least
          14 days before they take effect. Continuing to use the Services after the effective date constitutes
          acceptance of the revised Terms.
        </p>

        <H2>11. Governing law and disputes</H2>
        <p>
          These Terms are governed by the laws of the United Republic of Tanzania. Any dispute arising from or
          relating to these Terms or the Services is subject to the exclusive jurisdiction of the courts of
          {" "}{company.location}, except where mandatory consumer-protection laws of your jurisdiction provide
          otherwise.
        </p>

        <H2>12. Contact</H2>
        <p>
          Questions about these Terms? Email{" "}
          <Link href={`mailto:${company.email}`}>{company.email}</Link>, or write to {company.name} at{" "}
          {company.location}.
        </p>

        <Note>
          These Terms are the current working version drafted for pilot use. We recommend an independent legal
          review before relying on them for enterprise contracts or disputes.
        </Note>
      </Prose>
    </article>
  );
}

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-5 mb-2 text-[20px] leading-tight font-extrabold tracking-tight text-ink">{children}</h2>;
}

function Prose({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 text-[14.5px] leading-[1.65] font-normal text-ink [&_a]:font-bold [&_a]:text-redink [&_a]:underline [&_a]:underline-offset-2 [&_ul]:my-1 [&_ul]:ml-5 [&_ul]:list-disc [&_li]:my-1 [&_strong]:font-bold [&_b]:font-bold">
      {children}
    </div>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <aside className="mt-6 rounded-card border border-line bg-wash px-4 py-3 text-[12.5px] leading-[1.5] font-medium text-redink">
      {children}
    </aside>
  );
}
