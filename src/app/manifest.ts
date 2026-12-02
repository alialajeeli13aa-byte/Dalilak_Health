import type { MetadataRoute } from "next";
import { getDictionary } from "@/i18n";

/** بيان التطبيق بالعربية (اللغة الافتراضية). الواجهة الإنجليزية متاحة من داخل التطبيق */
export default function manifest(): MetadataRoute.Manifest {
  const t = getDictionary("ar");
  return {
    name: t.meta.siteName,
    short_name: t.meta.siteName,
    description: t.meta.description,
    lang: "ar",
    dir: "rtl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F3F5F4",
    theme_color: "#0E2A30",
    categories: ["health", "medical"],
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
