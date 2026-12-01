import type { MetadataRoute } from "next";
import { localizePath, LOCALES } from "@/i18n";
import { getActiveSlugs, getCities, getDoctorSlugs } from "@/lib/data/public";
import { facilityPath, siteUrl } from "@/lib/links";
import { ACTIVE_FACILITY_TYPES, FACILITY_TYPE_URL } from "@/lib/strings";

type Entry = { path: string; changeFrequency: "daily" | "weekly" | "monthly"; priority: number };

/** كل صفحة باللغتين، مع روابط اللغة البديلة */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [slugs, cities, doctors] = await Promise.all([getActiveSlugs(), getCities(), getDoctorSlugs()]);
  const entries: Entry[] = [
    { path: "/", changeFrequency: "daily", priority: 1 },
    { path: "/emergency", changeFrequency: "monthly", priority: 0.8 },
    { path: "/on-duty", changeFrequency: "daily", priority: 0.8 },
    { path: "/visiting", changeFrequency: "daily", priority: 0.7 },
    ...cities.flatMap((c) =>
      ACTIVE_FACILITY_TYPES.map((t) => ({
        path: `/${c.slug}/${FACILITY_TYPE_URL[t]}`,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
    ),
    ...slugs.map((slug) => ({ path: facilityPath(slug), changeFrequency: "weekly" as const, priority: 0.6 })),
    ...doctors.map((slug) => ({ path: `/d/${slug}`, changeFrequency: "weekly" as const, priority: 0.5 })),
  ];
  return entries.flatMap((e) =>
    LOCALES.map((locale) => ({
      url: `${base}${localizePath(locale, e.path)}`,
      changeFrequency: e.changeFrequency,
      priority: locale === "ar" ? e.priority : Math.round(e.priority * 8) / 10,
      alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `${base}${localizePath(l, e.path)}`])) },
    })),
  );
}
