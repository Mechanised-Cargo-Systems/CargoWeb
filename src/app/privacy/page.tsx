import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { company, baseURL } from "@/content/site";

export const metadata: Metadata = buildMetadata({
  title: "Privacy Policy",
  description: `How ${company.name} collects, uses, and safeguards personal information through our website and client portal.`,
  path: "/privacy",
});

// Encoded dates — bumped by hand on material changes rather than Date.now(),
// which would read as today-on-every-render and look like spam to crawlers.
const LAST_UPDATED = "26 November 2026";
const EFFECTIVE = "26 November 2026";

export default function PrivacyPage() {
  return (
    <article className="mx-auto flex max-w-[800px] flex-col gap-6 px-6 pt-[120px] pb-20 sm:px-10 sm:pt-[130px] sm:pb-[90px]">
      <header className="flex flex-col gap-2">
        <span className="self-start rounded-pill border border-line bg-wash px-3 py-1.5 text-[10.5px] leading-none font-bold tracking-[0.14em] text-redink">
          LEGAL
        </span>
        <h1 className="text-[length:clamp(32px,5vw,52px)] leading-[0.98] font-black tracking-[-0.03em]">
          Privacy Policy
        </h1>
        <p className="text-[14px] leading-[1.55] font-normal text-mute">
          Effective <b className="text-ink">{EFFECTIVE}</b> · Last updated <b className="text-ink">{LAST_UPDATED}</b>
        </p>
      </header>

      <Prose>
        <p>
          {company.name} (<b>we</b>, <b>us</b>) respects your privacy. This Policy explains what personal
          information we collect about you when you use our website at{" "}
          <Link href={baseURL}>{baseURL.replace(/^https?:\/\//, "")}</Link> and the {company.shortName} client
          portal (the <b>Services</b>), why we collect it, how we protect it, and the rights you have over it.
        </p>
        <p>
          We handle personal information in line with the Tanzania Data Protection Act (and its regulations)
          and, where applicable to our handling of EU/UK visitors&apos; data, the General Data Protection
          Regulation (GDPR). Where these frameworks grant stronger rights than the other, the stronger standard
          applies.
        </p>

        <H2>1. Information we collect</H2>
        <p>We only collect what we need to deliver the Services. Specifically:</p>
        <ul>
          <li>
            <b>Account information:</b> email address and a hashed password when you sign up; display name,
            phone number, and company if you add them in Settings.
          </li>
          <li>
            <b>Request content:</b> everything you put into a request — direction, mode, origin, destination,
            cargo value, incoterm, cargo summary, documents you upload, and messages you exchange with our team.
          </li>
          <li>
            <b>Operational metadata:</b> your IP address, approximate timezone, device type, browser, and
            interaction events sufficient to run rate-limiting, error reporting, and basic analytics.
          </li>
          <li>
            <b>Communications:</b> messages you send through the portal and emails we exchange outside it.
          </li>
          <li>
            <b>Preferences:</b> theme, notification settings, acceptance of these policies.
          </li>
        </ul>
        <p>
          We don&apos;t deliberately collect special-category data (health, biometrics, political views,
          religious beliefs, etc.). If any such data appears inside a cargo brief or document you upload, we
          treat it with the same confidentiality as the rest of your request.
        </p>

        <H2>2. Why we collect it (legal bases)</H2>
        <p>We process your information for the following purposes, each tied to a lawful basis:</p>
        <ul>
          <li>
            <b>Delivering the Services</b> — fulfilling our contract with you. Includes account creation,
            request handling, email delivery of magic links and confirmations, document storage.
          </li>
          <li>
            <b>Keeping the Services secure</b> — our legitimate interest. Includes rate-limiting, fraud
            prevention, server logs, Sentry error reports.
          </li>
          <li>
            <b>Operational communication</b> — fulfilling our contract with you. Status change emails and
            reply notifications, which you can switch off in Settings.
          </li>
          <li>
            <b>Legal and tax compliance</b> — necessary for compliance with Tanzanian law, including retention
            of records required by TRA and customs authorities.
          </li>
          <li>
            <b>Marketing communication</b> — your explicit opt-in (newsletter signup). You can unsubscribe at
            any time; we don&apos;t re-subscribe you without a fresh opt-in.
          </li>
        </ul>

        <H2>3. Who we share it with</H2>
        <p>
          We don&apos;t sell your personal information to anyone. We share it only with the following
          categories of recipient, and only as needed:
        </p>
        <ul>
          <li>
            <b>Service providers (data processors) acting on our instructions:</b> Supabase (database, auth,
            storage, hosted in the EU region we&apos;ve selected), Mailtrap (transactional email relay),
            Upstash (rate-limit counters), Mapbox (map tiles), Vercel (hosting + analytics), Sentry (error
            reporting). Each is bound by its own data-processing agreement with us.
          </li>
          <li>
            <b>Carriers, customs authorities, and agents</b> we engage to fulfill your cargo request. We share
            only the information strictly necessary for that engagement (commercial invoice, packing list,
            BL/airway bill, HS classification, consignee details).
          </li>
          <li>
            <b>Legal and regulatory authorities</b> if required by a valid Tanzanian court order, subpoena, or
            equivalent legal process.
          </li>
          <li>
            <b>Successors in interest</b> if {company.name} is acquired or reorganised — in which case your
            information passes with the same obligations under this Policy.
          </li>
        </ul>

        <H2>4. Where your information is stored</H2>
        <p>
          Our primary database and object storage run on Supabase in the EU (London region). Transactional
          email flows through Mailtrap. Vercel hosts our application. Some of these providers may transfer
          data to other regions as part of their global infrastructure; they do so under standard contractual
          clauses that offer protections equivalent to those under the GDPR and the Tanzania DPA.
        </p>

        <H2>5. How long we keep it</H2>
        <p>
          We keep account data for as long as your account is active. If you delete your account (via Settings
          → Delete account), we remove your profile, requests, messages, and uploaded documents from our live
          systems within 30 days. Audit log entries are kept for compliance; their reference to you becomes
          null after deletion so the entry remains (for the integrity of the log) but can no longer identify
          you.
        </p>
        <p>
          Business records we&apos;re required to retain under Tanzanian tax, customs, or anti-money-laundering
          law are kept for the statutory retention period even after account deletion. These records are
          segregated from the portal and accessible only on a legal basis.
        </p>

        <H2>6. Your rights</H2>
        <p>You have the following rights over your information:</p>
        <ul>
          <li><b>Access</b> — download a copy of your data from Settings → Download my data.</li>
          <li><b>Correction</b> — update your profile fields directly in Settings; message us for anything else.</li>
          <li><b>Deletion</b> — delete your account from Settings → Delete account. See §5 for carve-outs.</li>
          <li><b>Opt-out of notification email</b> — Settings → Notifications.</li>
          <li>
            <b>Objection, restriction, or portability</b> — email <Link href={`mailto:${company.email}`}>{company.email}</Link>
            {" "}with your request. We respond within 30 days.
          </li>
          <li>
            <b>Complaint</b> — if you believe we&apos;ve mishandled your data, raise it with us first; if
            unresolved, you can complain to the Tanzania Personal Data Protection Commission, or (for EU
            visitors) your local supervisory authority.
          </li>
        </ul>

        <H2>7. Security</H2>
        <p>
          We take the usual engineering precautions: TLS in transit, encrypted storage at rest, per-user
          row-level security enforced at the database layer, server-side authentication of every mutation,
          rate limiting on auth and upload endpoints, a strict content security policy on our pages, and
          server-side scrubbing of secrets before they ever reach our error reporter. No system is perfectly
          secure; if we become aware of a breach that materially affects you, we&apos;ll notify you within
          72 hours of detection.
        </p>

        <H2>8. Cookies and similar technologies</H2>
        <p>
          We use cookies and local browser storage only where needed. Strictly-necessary cookies load for
          everyone; everything else needs your explicit consent, which you give (and can change at any time)
          through the banner on first visit or the <b>Cookie preferences</b> link in the site footer.
        </p>
        <p>
          <b>Current inventory</b>:
        </p>
        <ul>
          <li>
            <b>Supabase auth session</b> (<code>sb-&lt;project&gt;-auth-token</code> and chunked variants) —
            HTTP cookie set only after you sign in to the portal. Keeps you signed in and refreshes the token
            as you navigate. <b>Strictly necessary</b>; set regardless of the consent banner because the
            portal cannot function without it. Processed by Supabase in the EU region.
          </li>
          <li>
            <b>Consent record</b> (<code>mcs_consent</code>) — HTTP cookie that stores your cookie choices
            (version, timestamp, per-category flags) for about six months. <b>Strictly necessary</b>; set
            when you make a choice so we don&apos;t ask again every page load.
          </li>
          <li>
            <b>Theme preference</b> (<code>theme</code> localStorage key) — remembers your light/dark mode
            setting so the page doesn&apos;t flash on load. Written only when you click the theme toggle;
            it&apos;s a browser storage entry, not a cookie, and never leaves your device.
          </li>
          <li>
            <b>New-request draft</b> (<code>mcs-portal-draft-request-v1</code> localStorage key) — autosaves
            an in-progress cargo brief inside the portal so a tab close doesn&apos;t lose your work. Cleared
            on successful submit. Set only inside the authenticated portal, never on the public site.
          </li>
          <li>
            <b>Vercel Analytics</b> and <b>Vercel Speed Insights</b> — aggregate page-view and performance
            measurement. <i>Cookieless</i> — no persistent identifier is written to your device — but they
            still process your IP and user agent server-side, so we gate them behind the <b>Analytics</b>
            consent category. Data processed by Vercel in the US/EU.
          </li>
          <li>
            <b>Sentry</b> (error reporting) — we run Sentry on three surfaces with different legal bases:
            <ul>
              <li>
                <b>Server and edge errors</b> (every request): generated for every server-side or
                middleware failure, as our legitimate interest in keeping the Services secure and
                available (§2). When you have <b>not</b> granted the Analytics category, we strip your
                IP, user agent, URL, and referer from the event before it leaves our servers, so only
                the error class, stack trace, and pathname reach Sentry. Authorization and Cookie
                headers are always stripped regardless of your choice.
              </li>
              <li>
                <b>Client-side errors + Session Replay on error</b>: gated behind the Analytics
                consent category. Session Replay captures only on error (not for normal sessions). If
                you withdraw consent mid-session, we tear down the client SDK on the save — no more
                beacons from that page — though a page you had already loaded before you granted may
                have emitted events earlier.
              </li>
            </ul>
            All Sentry data is processed in the US/EU.
          </li>
          <li>
            <b>Mapbox</b> — map tiles on the Network and Tracking pages. Usage telemetry sent to Mapbox
            without setting a first-party cookie on this domain. Processed in the US.
          </li>
        </ul>
        <p>
          We do not run advertising trackers, retargeting pixels, or third-party cookies. We do not share
          your browsing behaviour with social networks or ad networks. You can withdraw analytics consent at
          any time by clicking <b>Cookie preferences</b> in the footer and un-ticking the Analytics
          category — the next page load will not initialise the analytics SDKs. For the current page,
          already-loaded SDKs will keep running until you refresh or navigate.
        </p>
        <p>
          <b>Cross-border transfer notice</b>: enabling the Analytics category means your IP address and
          user agent are processed by vendors (Vercel, Sentry) outside Tanzania. We rely on the vendors&apos;
          standard contractual clauses as the lawful transfer mechanism. The strictly-necessary cookies above
          are also processed partially outside Tanzania (Supabase EU region, Vercel hosting) and are covered
          by the same transfer safeguards.
        </p>

        <H2>9. Children</H2>
        <p>
          The Services aren&apos;t directed at children under 18. If you believe we&apos;ve collected
          information from a child, email us and we&apos;ll remove it.
        </p>

        <H2>10. Changes to this Policy</H2>
        <p>
          We may update this Policy from time to time. When we do, we&apos;ll bump the &quot;Last updated&quot;
          date at the top of this page and, for material changes, notify you by email or in the portal at least
          14 days before they take effect.
        </p>

        <H2>11. Contact</H2>
        <p>
          Email our Data Protection contact at <Link href={`mailto:${company.email}`}>{company.email}</Link>, or
          write to {company.name}, {company.location}.
        </p>

        <Note>
          This is the current working version drafted for pilot use. Before relying on it for enterprise
          engagement or responding to a regulatory inquiry, we recommend an independent legal review for
          jurisdiction-specific requirements.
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
