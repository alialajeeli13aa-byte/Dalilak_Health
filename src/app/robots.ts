import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/links";

const PRIVATE = ["/dashboard", "/admin", "/api", "/login", "/register"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: [...PRIVATE, ...PRIVATE.filter((p) => p !== "/api").map((p) => `/en${p}`)] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
