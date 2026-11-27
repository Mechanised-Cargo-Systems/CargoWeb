import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import { PublicChrome } from "@/components/layout/PublicChrome";
import { AuthErrorCatcher } from "@/components/portal/AuthErrorCatcher";
import { ToastProvider } from "@/components/ui/Toast";
import { company, baseURL } from "@/content/site";
import { getPosts } from "@/lib/utils";
import "./globals.css";
import { AnalyticsGate } from "@/components/consent/AnalyticsGate";
import { ConsentMount } from "@/components/consent/ConsentMount";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-archivo",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(baseURL),
  title: {
    default: `${company.name} — Seamless Cargo, Global Reach.`,
    template: `%s · ${company.name}`,
  },
  description: `${company.name} is a Tanzanian freight forwarder and customs clearance operator based in ${company.location}, moving cargo across East Africa and beyond since ${company.founded}.`,
  keywords: [
    "freight forwarder Tanzania",
    "customs clearance Tanzania",
    "clearing and forwarding agent",
    "road freight East Africa",
    "container shipping Dar es Salaam",
    "cross-border trucking Tanzania",
    "TESWS customs clearance",
  ],
  openGraph: {
    type: "website",
    siteName: company.name,
    locale: "en_US",
    images: [{ url: "/api/og", width: 1200, height: 630, alt: company.name }],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/api/og"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  formatDetection: { email: false, address: false, telephone: false },
  applicationName: company.name,
  authors: [{ name: company.name, url: baseURL }],
  creator: company.name,
  publisher: company.name,
  category: "logistics",
};

// Next 15+ requires viewport/themeColor exported separately from `metadata`.
// Mirrors the two theme-token blocks in globals.css so the browser UI (status
// bar, address bar) matches the active theme.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f5f4" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a09" },
  ],
};

const THEME_INIT_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem('theme');
    var theme = stored === 'light' || stored === 'dark'
      ? stored
      : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'light');
  }
})();
`;

// Services pulled from the real content source (not hand-duplicated) so the
// Organization's offer catalog never drifts from what /solutions actually lists.
const services = getPosts(["src", "content", "services"]);

const jsonLdGraph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${baseURL}/#organization`,
      name: company.name,
      legalName: company.name,
      url: baseURL,
      logo: `${baseURL}/icon.svg`,
      image: `${baseURL}/icon.svg`,
      email: company.email,
      foundingDate: String(company.founded),
      description: `Tanzanian freight forwarder and customs clearance (clearing & forwarding) operator offering road freight trucking, container consolidation, and cross-border transit since ${company.founded}.`,
      address: {
        "@type": "PostalAddress",
        addressLocality: "Dar es Salaam",
        addressCountry: "TZ",
      },
      areaServed: [
        { "@type": "Country", name: "Tanzania" },
        { "@type": "Place", name: "East Africa" },
      ],
      sameAs: ["https://www.wf-group.com/"],
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Logistics services",
        itemListElement: services.map((post) => ({
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: post.metadata.title,
            description: post.metadata.summary,
            url: `${baseURL}/solutions/${encodeURIComponent(post.slug)}`,
            provider: { "@id": `${baseURL}/#organization` },
            areaServed: "Tanzania",
          },
        })),
      },
    },
    {
      "@type": "WebSite",
      "@id": `${baseURL}/#website`,
      name: company.name,
      url: baseURL,
      publisher: { "@id": `${baseURL}/#organization` },
      inLanguage: "en",
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${plexMono.variable}`} suppressHydrationWarning>
      <head>
        {/* Early DNS/connect hints for the only two third-party origins the site
            touches at run time — cuts a round-trip off the first map tile and
            the first OG image fetch. */}
        <link rel="preconnect" href="https://api.mapbox.com" crossOrigin="" />
        <link rel="dns-prefetch" href="https://api.mapbox.com" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdGraph) }}
        />
      </head>
      <body>
        <a
          href="#main"
          className="absolute -top-[60px] left-4 z-1000 rounded-button bg-red px-[18px] py-3 font-bold text-white underline transition-[top] duration-250 ease-lift focus:top-4"
        >
          Skip to content
        </a>
        {/* Catches Supabase auth errors that arrive in the URL fragment or
            query string on ANY route — e.g. a magic link whose Site URL
            fallback dumped the user at `/?error=otp_expired`. Mounts
            everywhere so a misconfigured Supabase doesn't strand anyone. */}
        <AuthErrorCatcher />
        <ToastProvider>
          <PublicChrome>
            <main id="main">{children}</main>
          </PublicChrome>
        </ToastProvider>
        {/* ConsentMount lives at the root (not inside PublicChrome) so the
            preference center is reachable from inside the portal too. The
            banner itself is gated to public routes inside ConsentShell. */}
        <ConsentMount />
        <AnalyticsGate />
      </body>
    </html>
  );
}
