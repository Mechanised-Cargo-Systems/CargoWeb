import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pins the workspace root so Next.js doesn't get confused by the unrelated
  // lockfile that lives in the parent user directory.
  outputFileTracingRoot: process.cwd(),

  // Don't advertise the framework in response headers.
  poweredByHeader: false,

  // Serve AVIF/WebP from the image optimizer — the achievement JPGs alone are
  // ~1.6MB as sources; modern formats cut delivered weight by well over half.
  images: {
    formats: ["image/avif", "image/webp"],
  },

  // Raise the Server Actions body cap from Next's conservative 1 MB default to
  // match our 25 MB per-file upload limit in `uploadDocument`. Without this
  // Next 413s any file larger than 1 MB BEFORE our action runs — the server-
  // side validation is never reached.
  experimental: {
    serverActions: {
      bodySizeLimit: "25mb",
    },
  },

  /**
   * Production security headers. Applied to every route (including API and
   * portal). CSP uses report-only during initial rollout — flip the header
   * name from `Content-Security-Policy-Report-Only` to
   * `Content-Security-Policy` once production logs confirm no legitimate
   * resource is being blocked.
   *
   * Scoped carefully:
   *  - `connect-src` includes every third-party we fetch from server-side
   *    (Supabase, Mapbox, Open-Meteo, Nager, jsdelivr, AIS Stream wss,
   *    Vercel insights). Add new origins here when you add a new data source.
   *  - `img-src` allows data: URIs for the SVG truck art we render inline.
   *  - `script-src 'unsafe-inline'` is present because the theme-init
   *    script in layout.tsx runs inline to avoid FOUC; a nonce would be
   *    cleaner but would require threading through every route.
   */
  async headers() {
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.vercel-scripts.com https://api.mapbox.com https://cdn.jsdelivr.net",
      "style-src 'self' 'unsafe-inline' https://api.mapbox.com",
      "img-src 'self' data: blob: https: https://*.mapbox.com",
      "font-src 'self' data:",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.mapbox.com https://events.mapbox.com https://api.open-meteo.com https://date.nager.at https://cdn.jsdelivr.net https://latest.currency-api.pages.dev wss://stream.aisstream.io https://*.vercel-insights.com https://*.sentry.io https://*.upstash.io",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "upgrade-insecure-requests",
      // Collect violations at /api/csp-report while still report-only, so we can
      // confirm nothing legitimate breaks before flipping to enforced.
      "report-uri /api/csp-report",
    ].join("; ");

    return [
      {
        source: "/:path*",
        headers: [
          // HSTS — once the site is served over HTTPS production, lock
          // browsers into HTTPS for a year. The preload directive signals
          // we're ready to be added to the HSTS preload list (chrome://net-internals).
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains; preload" },
          // Clickjacking — no embedding in iframes anywhere, period.
          { key: "X-Frame-Options", value: "DENY" },
          // MIME-sniff off: browsers must honour Content-Type we send.
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Referrer: send origin cross-site, full path same-site. Protects
          // private portal URLs from leaking to third parties.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Opt out of Google's FLoC / Topics API. None of our users signed up for ad profiling.
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=(), browsing-topics=()" },
          // DNS prefetch helps a touch; the preconnect in layout.tsx does the heavy lifting.
          { key: "X-DNS-Prefetch-Control", value: "on" },
          // CSP — report-only initially so a misconfiguration can't take
          // down production. Flip to Content-Security-Policy once stable.
          { key: "Content-Security-Policy-Report-Only", value: csp },
        ],
      },
    ];
  },

  async redirects() {
    return [
      { source: "/about", destination: "/company", permanent: true },
      // Service slugs were renamed off their raw MDX filenames to kebab-case —
      // the two with "&" were actually unreachable (broken production routing),
      // the other two just didn't match the new convention. Redirect all four
      // so no bookmark, backlink, or crawled URL dead-ends.
      {
        source: "/solutions/Deconsolidation&Consolidation",
        destination: "/solutions/deconsolidation-consolidation",
        permanent: true,
      },
      {
        source: "/solutions/Import&ExportCustomsClearance",
        destination: "/solutions/import-export-customs-clearance",
        permanent: true,
      },
      {
        source: "/solutions/RoadFreightServices",
        destination: "/solutions/road-freight-services",
        permanent: true,
      },
      {
        source: "/solutions/TransitAndBondTruckServices",
        destination: "/solutions/transit-and-bond-truck-services",
        permanent: true,
      },
    ];
  },
};

// NOTE: Sentry source-map upload (withSentryConfig) is intentionally NOT wired
// here — this @sentry/nextjs v11 build does not surface `withSentryConfig` on
// its top-level entry, and runtime capture does not need it. Client capture
// runs via instrumentation-client.ts, server/edge via instrumentation.ts +
// onRequestError. To get de-minified client stacks later, add the Sentry
// bundler plugin with SENTRY_AUTH_TOKEN/ORG/PROJECT in the build env.
export default nextConfig;
