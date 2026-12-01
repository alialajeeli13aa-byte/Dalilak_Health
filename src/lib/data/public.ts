import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { FacilityType } from "@/lib/strings";
import { getStore } from "./store";
import {
  activeFacilitySlugs,
  doctorDetailsBySlug,
  facilitiesByCityType,
  facilityDetailsBySlug,
  pharmaciesWithDuties,
  publicDoctorSlugs,
  search,
  upcomingVisits,
} from "./queries";

// قراءات الصفحات العامة: مخزّنة في الكاش، وتتحدث عبر updateTag بعد أي تعديل.
export const TAGS = {
  facilities: "facilities",
  facility: (slug: string) => `facility:${slug}`,
  catalog: "catalog",
} as const;

export async function getCities() {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.catalog);
  return getStore().cities.map((c) => ({ ...c }));
}

export async function getCityBySlug(slug: string) {
  const all = await getCities();
  return all.find((c) => c.slug === slug) ?? null;
}

export async function getCatalog() {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.catalog);
  const s = getStore();
  return {
    services: s.services.map((x) => ({ ...x })),
    specialties: s.specialties.map((x) => ({ ...x })),
    plans: s.plans.map((p) => ({ ...p, features: { ...p.features } })),
  };
}

export async function getFacilityDetails(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.facilities, TAGS.facility(slug));
  return facilityDetailsBySlug(slug, new Date());
}

export async function getActiveSlugs() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.facilities);
  return activeFacilitySlugs();
}

export async function getFacilitiesInCity(cityId: string, type: FacilityType | null) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.facilities);
  return facilitiesByCityType(cityId, type, new Date());
}

export async function searchPublic(query: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.facilities);
  return search(query, new Date());
}

// الدكاترة والزيارات والمناوبات تعتمد على المنشآت (ظهورها وباقتها)، فنفس الوسم يكفي
export async function getDoctorDetails(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.facilities);
  return doctorDetailsBySlug(slug, new Date());
}

export async function getDoctorSlugs() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.facilities);
  return publicDoctorSlugs(new Date());
}

export async function getUpcomingVisits() {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.facilities);
  return upcomingVisits(new Date());
}

export async function getPharmaciesWithDuties(cityId: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.facilities);
  return pharmaciesWithDuties(cityId, new Date());
}
