import "server-only";
import type {
  Doctor,
  DoctorDetails,
  DutyWindow,
  Facility,
  FacilityDetails,
  FacilityLicense,
  FacilitySummary,
  LicenseInfo,
  LicenseState,
  Plan,
  PublicDoctor,
  PublicVisit,
  SubscriptionRequest,
  SubscriptionRequestInfo,
} from "@/types/domain";
import type { FacilityType } from "@/lib/strings";
import { COMING_SOON_TYPES } from "@/lib/strings";
import { normalizeArabic } from "@/lib/arabic";
import { isOpenNow, tripoliDate } from "@/lib/hours";
import { currentPlan } from "@/lib/plans";
import { getStore } from "./store";

// قراءات بدون كاش. الصفحات العامة تمر عبر public.ts (مع "use cache").

/** المنشآت المميزة تظهر أولاً داخل نفس نطاق المسافة فقط (كل 2 كم نطاق) */
const FEATURED_BAND_M = 2000;
export const DEFAULT_RADIUS_KM = 25;
export const MAX_RADIUS_KM = 1500;
/** مناوبات الصيدلية اللي تنبعت مع البطاقة (الحالة الحية تنحسب منها في المتصفح) */
const DUTY_LOOKAHEAD_DAYS = 8;

export function planFor(facilityId: string, now: Date): Plan {
  const s = getStore();
  return currentPlan(facilityId, s.subscriptions, s.plans, now);
}

export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** المناوبات الحالية والقادمة لصيدلية */
export function dutyWindows(facilityId: string, now: Date, days = DUTY_LOOKAHEAD_DAYS): DutyWindow[] {
  const t = now.getTime();
  const until = t + days * 86_400_000;
  return getStore()
    .duties.filter((d) => d.facilityId === facilityId && Date.parse(d.endsAt) > t && Date.parse(d.startsAt) < until)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map((d) => ({ startsAt: d.startsAt, endsAt: d.endsAt }));
}

export function toSummary(f: Facility, now: Date): FacilitySummary {
  const s = getStore();
  const plan = planFor(f.id, now);
  const city = s.cities.find((c) => c.id === f.cityId);
  return {
    id: f.id,
    slug: f.slug,
    name: f.name,
    nameEn: f.nameEn,
    type: f.type,
    cityName: city?.name ?? "",
    cityNameEn: city?.nameEn ?? "",
    address: f.address,
    lat: f.lat,
    lng: f.lng,
    phone: f.phones[0] ?? null,
    is24_7: f.is24_7,
    hours: s.hours.get(f.id) ?? [],
    showVerified: Boolean(validLicense(f.id, now)),
    featured: f.isFeatured && plan.features.featured,
    duties: f.type === "pharmacy" ? dutyWindows(f.id, now) : [],
  };
}

function isPublic(f: Facility): boolean {
  return f.status === "active" && !COMING_SOON_TYPES.includes(f.type);
}

/** الدكاترة يظهروا في منشأة فقط إذا هي عامة وباقتها فيها الدكاترة */
function doctorsVisibleAt(facilityId: string, now: Date): boolean {
  const f = getStore().facilities.find((x) => x.id === facilityId);
  return Boolean(f && isPublic(f) && planFor(f.id, now).features.doctors);
}

export type NearbyParams = {
  lat: number;
  lng: number;
  radiusKm?: number;
  types?: FacilityType[];
  openNow?: boolean;
  limit?: number;
};

/** مقابل RPC nearby_facilities */
export function nearbyFacilities(params: NearbyParams, now: Date): FacilitySummary[] {
  const { lat, lng, types, openNow = false, limit = 100 } = params;
  const radiusM = Math.min(params.radiusKm ?? DEFAULT_RADIUS_KM, MAX_RADIUS_KM) * 1000;
  const s = getStore();

  return s.facilities
    .filter(isPublic)
    .filter((f) => !types?.length || types.includes(f.type))
    .map((f) => ({ ...toSummary(f, now), distanceM: Math.round(distanceMeters(lat, lng, f.lat, f.lng)) }))
    .filter((f) => f.distanceM <= radiusM)
    .filter((f) => !openNow || isOpenNow(f.hours, f.is24_7, now, f.duties))
    .sort((a, b) => {
      const band = Math.floor(a.distanceM / FEATURED_BAND_M) - Math.floor(b.distanceM / FEATURED_BAND_M);
      if (band !== 0) return band;
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return a.distanceM - b.distanceM;
    })
    .slice(0, limit);
}

/**
 * الأقرب عبر RPC nearby_facilities في Supabase (PostGIS: ST_DWithin و ST_Distance)، والبطاقات تُبنى من الذاكرة.
 * عند تعذّر الاتصال يُحسب في الذاكرة بنفس القواعد.
 */
export async function nearbyFacilitiesDb(params: NearbyParams, now: Date): Promise<FacilitySummary[]> {
  const { supabaseStateless } = await import("@/lib/supabase/server");
  const { data, error } = await supabaseStateless().rpc("nearby_facilities", {
    lat: params.lat,
    lng: params.lng,
    radius_km: Math.min(params.radiusKm ?? DEFAULT_RADIUS_KM, MAX_RADIUS_KM),
    types: params.types?.length ? params.types : null,
    open_now: params.openNow ?? false,
    max_results: params.limit ?? 100,
  });
  if (error || !Array.isArray(data)) {
    console.error("nearby_facilities:", error?.message);
    return nearbyFacilities(params, now);
  }
  const facilities = new Map(getStore().facilities.filter(isPublic).map((f) => [f.id, f]));
  return (data as { id: string; distance_m: number }[]).flatMap((r) => {
    const f = facilities.get(r.id);
    return f ? [{ ...toSummary(f, now), distanceM: r.distance_m }] : [];
  });
}

function specialtyOf(d: Doctor) {
  return getStore().specialties.find((sp) => sp.id === d.specialtyId) ?? null;
}

/** المنشآت العامة اللي الدكتور ظاهر فيها حالياً */
function visiblePlacesOf(doctorId: string, now: Date): string[] {
  return getStore()
    .affiliations.filter((a) => a.doctorId === doctorId && a.isActive && doctorsVisibleAt(a.facilityId, now))
    .map((a) => a.facilityId);
}

function schedulesAt(doctorId: string, facilityId: string) {
  return getStore()
    .doctorSchedules.filter((x) => x.doctorId === doctorId && x.facilityId === facilityId)
    .sort((a, b) => a.day - b.day || a.startsAt.localeCompare(b.startsAt));
}

/** زيارات حالية وقادمة (اللي ما خلصتش) في منشآت ظاهرة */
export function upcomingVisits(now: Date, filter: { facilityId?: string; doctorId?: string } = {}): PublicVisit[] {
  const s = getStore();
  const today = tripoliDate(now);
  return s.visits
    .filter((v) => v.endsOn >= today)
    .filter((v) => (!filter.facilityId || v.facilityId === filter.facilityId) && (!filter.doctorId || v.doctorId === filter.doctorId))
    .filter((v) => doctorsVisibleAt(v.facilityId, now))
    .sort((a, b) => a.startsOn.localeCompare(b.startsOn))
    .flatMap((v) => {
      const d = s.doctors.find((x) => x.id === v.doctorId);
      const f = s.facilities.find((x) => x.id === v.facilityId);
      const city = f && s.cities.find((c) => c.id === f.cityId);
      const specialty = d && specialtyOf(d);
      if (!d || !f || !city || !specialty) return [];
      return [
        {
          id: v.id,
          startsOn: v.startsOn,
          endsOn: v.endsOn,
          visitingFrom: v.visitingFrom,
          note: v.note,
          doctor: { slug: d.slug, fullName: d.fullName, fullNameEn: d.fullNameEn, title: d.title, specialty, photo: d.photo },
          facility: {
            slug: f.slug,
            name: f.name,
            nameEn: f.nameEn,
            type: f.type,
            cityName: city.name,
            cityNameEn: city.nameEn,
            citySlug: city.slug,
            phone: f.phones[0] ?? null,
          },
        },
      ];
    });
}

export function facilityDetailsBySlug(
  slug: string,
  now: Date,
  { includeInactive = false }: { includeInactive?: boolean } = {},
): FacilityDetails | null {
  const s = getStore();
  const f = s.facilities.find((x) => x.slug === slug);
  if (!f || (!includeInactive && !isPublic(f))) return null;
  const city = s.cities.find((c) => c.id === f.cityId);
  if (!city) return null;

  const plan = planFor(f.id, now);
  const serviceIds = new Set(s.facilityServices.filter((x) => x.facilityId === f.id).map((x) => x.serviceId));

  let doctors: PublicDoctor[] | null = null;
  if (plan.features.doctors) {
    // الدكاترة الزائرين ما عندهمش ارتباط دائم، فيظهروا بس في قسم الزيارات
    doctors = s.affiliations
      .filter((a) => a.facilityId === f.id && a.isActive)
      .flatMap((a) => {
        const d = s.doctors.find((x) => x.id === a.doctorId);
        const specialty = d && specialtyOf(d);
        if (!d || !specialty) return [];
        return [
          {
            id: d.id,
            slug: d.slug,
            fullName: d.fullName,
            fullNameEn: d.fullNameEn,
            title: d.title,
            photo: d.photo,
            bio: d.bio,
            specialty,
            schedules: schedulesAt(d.id, f.id),
            otherPlaces: visiblePlacesOf(d.id, now).filter((id) => id !== f.id).length,
          },
        ];
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName, "ar"));
  }

  return {
    ...toSummary(f, now),
    phones: f.phones,
    whatsapp: f.whatsapp,
    email: f.email,
    description: f.description,
    coverImage: f.coverImage,
    logo: f.logo,
    city,
    services: s.services.filter((x) => serviceIds.has(x.id)),
    doctors,
    visits: plan.features.doctors ? upcomingVisits(now, { facilityId: f.id }) : null,
    photos: plan.features.gallery
      ? s.photos.filter((p) => p.facilityId === f.id).sort((a, b) => a.sortOrder - b.sortOrder)
      : null,
    updatedAt: f.updatedAt,
  };
}

/** صفحة الدكتور: يظهر فقط إذا عنده مكان واحد ظاهر على الأقل، أو زيارة قادمة */
export function doctorDetailsBySlug(slug: string, now: Date): DoctorDetails | null {
  const s = getStore();
  const d = s.doctors.find((x) => x.slug === slug);
  const specialty = d && specialtyOf(d);
  if (!d || !specialty) return null;

  const places = visiblePlacesOf(d.id, now).flatMap((facilityId) => {
    const f = s.facilities.find((x) => x.id === facilityId);
    return f ? [{ facility: toSummary(f, now), schedules: schedulesAt(d.id, f.id) }] : [];
  });
  const visits = upcomingVisits(now, { doctorId: d.id });
  if (places.length === 0 && visits.length === 0) return null;

  return {
    id: d.id,
    slug: d.slug,
    fullName: d.fullName,
    fullNameEn: d.fullNameEn,
    title: d.title,
    photo: d.photo,
    bio: d.bio,
    specialty,
    places,
    visits,
    updatedAt: d.updatedAt,
  };
}

export function publicDoctorSlugs(now: Date): string[] {
  const s = getStore();
  return s.doctors
    .filter((d) => visiblePlacesOf(d.id, now).length > 0 || s.visits.some((v) => v.doctorId === d.id))
    .map((d) => d.slug);
}

/** صيدليات المدينة مع مناوباتها (لصفحة "الصيدليات المناوبة") */
export function pharmaciesWithDuties(cityId: string, now: Date): FacilitySummary[] {
  return getStore()
    .facilities.filter((f) => isPublic(f) && f.type === "pharmacy" && f.cityId === cityId)
    .map((f) => toSummary(f, now))
    .sort((a, b) => a.name.localeCompare(b.name, "ar"));
}

export function facilitiesByCityType(cityId: string, type: FacilityType | null, now: Date): FacilitySummary[] {
  return getStore()
    .facilities.filter((f) => isPublic(f) && f.cityId === cityId && (!type || f.type === type))
    .map((f) => toSummary(f, now))
    .sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name, "ar"));
}

export function activeFacilitySlugs(): string[] {
  return getStore().facilities.filter(isPublic).map((f) => f.slug);
}

type NamePair = { name: string; nameEn: string | null };
export type DoctorHit = {
  slug: string;
  fullName: string;
  fullNameEn: string | null;
  title: string | null;
  specialty: NamePair;
  places: NamePair[];
};

export type SearchResults = {
  facilities: (FacilitySummary & { matched: string[] })[];
  doctors: DoctorHit[];
};

/** بحث واحد: أسماء المنشآت، الخدمات، الدكاترة، التخصصات — مع توحيد الكتابة العربية */
export function search(query: string, now: Date, limit = 40): SearchResults {
  const q = normalizeArabic(query);
  if (q.length < 2) return { facilities: [], doctors: [] };
  const s = getStore();
  const has = (text: string | null | undefined) => Boolean(text) && normalizeArabic(text as string).includes(q);

  const publicFacilities = s.facilities.filter(isPublic);
  // البحث يطابق الاسم العربي أو الإنجليزي
  const matchedServices = new Set(s.services.filter((x) => has(x.name) || has(x.nameEn)).map((x) => x.id));
  const matchedSpecialtyIds = new Set(s.specialties.filter((x) => has(x.name) || has(x.nameEn)).map((x) => x.id));

  const doctorHits = s.doctors
    .filter((d) => d.fullNameNormalized.includes(q) || has(d.fullNameEn) || matchedSpecialtyIds.has(d.specialtyId))
    .map((d) => ({ d, places: visiblePlacesOf(d.id, now) }))
    .filter((x) => x.places.length > 0);
  const facilitiesWithMatchedDoctors = new Set(doctorHits.flatMap((x) => x.places));

  const facilities = publicFacilities
    .map((f) => {
      const matched: string[] = [];
      if (f.nameNormalized.includes(q) || has(f.nameEn) || has(f.address)) matched.push("name");
      const svc = s.facilityServices
        .filter((x) => x.facilityId === f.id && matchedServices.has(x.serviceId))
        .map((x) => `service:${x.serviceId}`);
      if (svc.length) matched.push(...svc);
      if (facilitiesWithMatchedDoctors.has(f.id)) matched.push("doctors");
      return { f, matched };
    })
    .filter((x) => x.matched.length > 0)
    .map(({ f, matched }) => ({ ...toSummary(f, now), matched }))
    .sort((a, b) => Number(b.matched.includes("name")) - Number(a.matched.includes("name")) || Number(b.featured) - Number(a.featured))
    .slice(0, limit);

  const doctors: DoctorHit[] = doctorHits.slice(0, limit).map(({ d, places }) => {
    const specialty = specialtyOf(d);
    return {
      slug: d.slug,
      fullName: d.fullName,
      fullNameEn: d.fullNameEn,
      title: d.title,
      specialty: { name: specialty?.name ?? "", nameEn: specialty?.nameEn ?? null },
      places: places.map((id) => {
        const f = s.facilities.find((x) => x.id === id);
        return { name: f?.name ?? "", nameEn: f?.nameEn ?? null };
      }),
    };
  });

  return { facilities, doctors };
}

export type DoctorLinkCandidate = {
  id: string;
  fullName: string;
  fullNameEn: string | null;
  title: string | null;
  specialty: { name: string; nameEn: string };
  places: { name: string; nameEn: string | null }[];
};

/** للوحة المنشأة: أطباء مسجّلون في المنصة وغير مرتبطين بمنشأتك، لربطهم بدلاً من إعادة إنشائهم */
export function findDoctorsToLink(query: string, facilityId: string, limit = 8): DoctorLinkCandidate[] {
  const q = normalizeArabic(query);
  if (q.length < 2) return [];
  const s = getStore();
  const linked = new Set(s.affiliations.filter((a) => a.facilityId === facilityId).map((a) => a.doctorId));
  const has = (text: string | null) => Boolean(text) && normalizeArabic(text as string).includes(q);
  return s.doctors
    .filter((d) => !linked.has(d.id) && (d.fullNameNormalized.includes(q) || has(d.fullNameEn)))
    .slice(0, limit)
    .map((d) => ({
      id: d.id,
      fullName: d.fullName,
      fullNameEn: d.fullNameEn,
      title: d.title,
      specialty: { name: specialtyOf(d)?.name ?? "", nameEn: specialtyOf(d)?.nameEn ?? "" },
      places: s.affiliations
        .filter((a) => a.doctorId === d.id)
        .map((a) => s.facilities.find((f) => f.id === a.facilityId))
        .filter((f) => f !== undefined)
        .map((f) => ({ name: f.name, nameEn: f.nameEn })),
    }));
}

/* ===== الترخيص ===== */

/** أيام التنبيه قبل انتهاء الترخيص */
export const LICENSE_WARNING_DAYS = 30;

/** نوع الملف: data URL (قبل الرفع) أو مرجع في التخزين الخاص (storage:licenses/....pdf) */
const fileKind = (ref: string): "image" | "pdf" => (ref.startsWith("data:application/pdf") || ref.endsWith(".pdf") ? "pdf" : "image");

export function toLicenseInfo(l: FacilityLicense, now: Date): LicenseInfo {
  const { file, ...rest } = l;
  return { ...rest, fileKind: fileKind(file), expired: l.expiresOn < tripoliDate(now) };
}

/** آخر ترخيص رفعته المنشأة (أياً كانت حالته) */
export function latestLicense(facilityId: string): FacilityLicense | undefined {
  return getStore()
    .licenses.filter((l) => l.facilityId === facilityId)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
}

/** الترخيص المقبول والساري (يمنح شارة «مرخّصة» ويسمح بالتفعيل) */
export function validLicense(facilityId: string, now: Date): FacilityLicense | undefined {
  const today = tripoliDate(now);
  return getStore()
    .licenses.filter((l) => l.facilityId === facilityId && l.status === "approved" && l.expiresOn >= today)
    .sort((a, b) => b.expiresOn.localeCompare(a.expiresOn))[0];
}

/** حالة الترخيص للوحات: تُبنى على آخر ترخيص مرفوع، مع الترخيص الساري إن وُجد */
export function licenseStatus(facilityId: string, now: Date): { state: LicenseState; latest: LicenseInfo | null; valid: LicenseInfo | null } {
  const latest = latestLicense(facilityId);
  const valid = validLicense(facilityId, now);
  const info = latest ? toLicenseInfo(latest, now) : null;
  let state: LicenseState = "missing";
  if (info) state = info.status === "approved" ? (info.expired ? "expired" : "approved") : info.status;
  return { state, latest: info, valid: valid ? toLicenseInfo(valid, now) : null };
}

/* ===== طلبات الاشتراك ===== */

export function toRequestInfo(r: SubscriptionRequest): SubscriptionRequestInfo {
  const { receipt, ...rest } = r;
  return { ...rest, receiptKind: fileKind(receipt) };
}

export function facilityRequests(facilityId: string): SubscriptionRequestInfo[] {
  return getStore()
    .subscriptionRequests.filter((r) => r.facilityId === facilityId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(toRequestInfo);
}

/** بيانات الدفع مكتملة بما يكفي لعرضها على المنشآت */
export function paymentConfigured(): boolean {
  const p = getStore().paymentSettings;
  return Boolean(p.bankName && p.accountHolder && p.accountNumber);
}
