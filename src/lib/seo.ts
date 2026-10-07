import type { Metadata } from "next";
import { company, baseURL } from "@/content/site";

// Core industry terms this business should rank for, present on every page.
// Page-level `keywords` extend this rather than replacing it.
const BASE_KEYWORDS = [
  "freight forwarder Tanzania",
  "customs clearance Tanzania",
  "clearing and forwarding agent",
  "road freight East Africa",
  "container shipping Dar es Salaam",
  "cross-border trucking Tanzania",
];

interface PageSeoInput {
  /** Omit to inherit the root layout's default title (used by the home page). */
  title?: string;
  description: string;
  /** Route path, e.g. "/solutions" or "/" — resolved against metadataBase. */
  path: string;
  keywords?: string[];
  /** Defaults to `title` (or the company name on the home page) when omitted. */
  ogImage?: { title: string; tag?: string };
  type?: "website" | "article";
}

/**
 * The one metadata builder every route (current and future) should call from
 * its `metadata` or `generateMetadata` export — keeps canonical URLs, OG/Twitter
 * cards, and the dynamic share image consistent without each page re-deriving them.
 */
export function buildMetadata({ title, description, path, keywords = [], ogImage, type = "website" }: PageSeoInput): Metadata {
  const ogTitle = ogImage?.title ?? title ?? company.name;
  const ogImageUrl = `/api/og?title=${encodeURIComponent(ogTitle)}${ogImage?.tag ? `&tag=${encodeURIComponent(ogImage.tag)}` : ""}`;

  return {
    ...(title ? { title } : {}),
    description,
    keywords: [...BASE_KEYWORDS, ...keywords],
    alternates: { canonical: path },
    openGraph: {
      description,
      url: path,
      type,
      siteName: company.name,
      images: [{ url: ogImageUrl, width: 1200, height: 630, alt: ogTitle }],
    },
    twitter: {
      card: "summary_large_image",
      description,
      images: [ogImageUrl],
    },
  };
}

interface BreadcrumbItem {
  name: string;
  path: string;
}

/** BreadcrumbList JSON-LD — pass only for pages with a matching visible breadcrumb. */
export function breadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.path === "/" ? baseURL : `${baseURL}${item.path}`,
    })),
  };
}
