import type { MetadataRoute } from "next";
import { getPosts } from "@/lib/utils";
import { baseURL } from "@/content/site";

const PRIORITY: Record<string, number> = {
  "": 1,
  "/quote": 0.8,
  "/company": 0.7,
  "/solutions": 0.7,
  "/tracking": 0.7,
  "/resources": 0.6,
  "/contact": 0.6,
  "/network": 0.5,
  "/portal": 0.4,
};

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/company", "/solutions", "/tracking", "/quote", "/resources", "/network", "/contact", "/portal"];
  const staticRoutes: MetadataRoute.Sitemap = paths.map((path) => ({
    url: `${baseURL}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: PRIORITY[path] ?? 0.5,
  }));

  const serviceRoutes: MetadataRoute.Sitemap = getPosts(["src", "content", "services"]).map((post) => ({
    // Slugs come straight from filenames and can contain characters (e.g. "&")
    // that are invalid unescaped in XML — encode before embedding in <loc>.
    url: `${baseURL}/solutions/${encodeURIComponent(post.slug)}`,
    lastModified: new Date(post.metadata.publishedAt),
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...staticRoutes, ...serviceRoutes];
}
