import type { MetadataRoute } from "next";
import { company } from "@/content/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${company.name} — Freight Forwarding & Customs Clearance`,
    short_name: company.shortName,
    description: `Freight forwarding, customs clearance, and road freight trucking across Tanzania and East Africa, based in ${company.location}.`,
    start_url: "/",
    display: "standalone",
    background_color: "#f6f5f4",
    theme_color: "#c8231a",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
