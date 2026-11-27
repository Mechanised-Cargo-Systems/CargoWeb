import type { MetadataRoute } from "next";
import { baseURL } from "@/content/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // /api/ is server-only; /portal is a client area with no public value;
        // keeping both out of the index saves crawl budget.
        disallow: ["/api/", "/portal"],
      },
    ],
    sitemap: `${baseURL}/sitemap.xml`,
    host: baseURL,
  };
}
