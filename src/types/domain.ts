// أنواع المجال كما يراها التطبيق (camelCase).
// types/database.ts سيُولّد لاحقاً من Supabase، وطبقة البيانات تحوّل بينهما.

import type { FacilityType } from "@/lib/strings";

export type FacilityStatus = "pending" | "active" | "suspended";
export type PlanKey = "free" | "basic" | "premium";
export type SubscriptionStatus = "active" | "expired" | "cancelled";
export type PaymentMethod = "manual" | "plutu";
export type MemberRole = "owner" | "editor";
export type EventKind = "view" | "call" | "directions";

/** 0 = السبت ... 6 = الجمعة */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type City = {
  id: string;
  name: string;
  nameEn: string;
  slug: string;
  lat: number;
  lng: number;
};

export type Service = { id: string; name: string; nameEn: string; slug: string };
export type Specialty = { id: string; name: string; nameEn: string; slug: string };

/** فترة عمل واحدة. يوم واحد ممكن فيه أكثر من فترة. "HH:MM" */
export type WorkingPeriod = {
  day: DayOfWeek;
  opensAt: string;
  closesAt: string;
  isClosed: boolean;
};

export type Facility = {
  id: string;
  slug: string;
  name: string;
  /** الاسم بالإنجليزية (اختياري، للنسخة الإنجليزية) */
  nameEn: string | null;
  nameNormalized: string;
  type: FacilityType;
  cityId: string;
  address: string;
  lat: number;
  lng: number;
  phones: string[];
  whatsapp: string | null;
  email: string | null;
  description: string | null;
  coverImage: string | null;
  logo: string | null;
  is24_7: boolean;
  status: FacilityStatus;
  isVerified: boolean;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
};

/**
 * الدكتور شخص مستقل: ممكن يخدم في أكثر من منشأة (عبر DoctorAffiliation).
 * المنشأة اللي أنشأت الملف (ownerFacilityId) هي اللي تعدّل بياناته الأساسية.
 */
export type Doctor = {
  id: string;
  slug: string;
  fullName: string;
  fullNameEn: string | null;
  fullNameNormalized: string;
  specialtyId: string;
  title: string | null;
  photo: string | null;
  bio: string | null;
  ownerFacilityId: string;
  createdAt: string;
  updatedAt: string;
};

/** ارتباط الدكتور بمنشأة. كل منشأة تتحكم في ظهوره عندها */
export type DoctorAffiliation = {
  doctorId: string;
  facilityId: string;
  isActive: boolean;
};

/** مواعيد الدكتور في منشأة معيّنة */
export type DoctorSchedule = {
  id: string;
  doctorId: string;
  facilityId: string;
  day: DayOfWeek;
  startsAt: string;
  endsAt: string;
  note: string | null;
};

/** زيارة مؤقتة لدكتور (مثلاً أخصائي جاي من تونس لمدة أسبوع). التواريخ "YYYY-MM-DD" بتوقيت طرابلس */
export type DoctorVisit = {
  id: string;
  doctorId: string;
  facilityId: string;
  startsOn: string;
  endsOn: string;
  visitingFrom: string | null;
  note: string | null;
  createdAt: string;
};

/** مناوبة صيدلية: فترة زمنية (ISO) مثلاً من 8 بالليل لـ 8 الصبح */
export type PharmacyDuty = {
  id: string;
  facilityId: string;
  startsAt: string;
  endsAt: string;
};

export type ReportKind = "phone_unreachable" | "closed_permanently" | "wrong_hours" | "wrong_location" | "wrong_info";
export type ReportStatus = "open" | "resolved";

/** بلاغ من زائر عن معلومة غلط — بدون أي بيانات شخصية */
/** بلاغ مفتوح واحد لكل (منشأة، نوع): البلاغات المتشابهة تُدمج فيه بعدّاد */
export type FacilityReport = {
  id: string;
  facilityId: string;
  kind: ReportKind;
  /** عدد الزوار الذين أبلغوا (عدد الطلبات المدموجة) */
  count: number;
  /** آخر الملاحظات المختلفة، الأحدث أولاً (حتى REPORT_MAX_NOTES) */
  notes: string[];
  status: ReportStatus;
  createdAt: string;
  lastReportedAt: string;
  resolvedAt: string | null;
};

export type FacilityPhoto = {
  id: string;
  facilityId: string;
  url: string;
  sortOrder: number;
};

/* ===== الترخيص وطلبات الاشتراك ===== */

export type ReviewStatus = "pending" | "approved" | "rejected";

/**
 * ترخيص مزاولة المنشأة: إجباري قبل التفعيل، ويراجعه مدير المنصة.
 * الملف خاص: يراه صاحب المنشأة ومدير المنصة فقط (لاحقاً: حاوية خاصة في Supabase Storage).
 */
export type FacilityLicense = {
  id: string;
  facilityId: string;
  number: string;
  authority: string;
  /** "YYYY-MM-DD" */
  expiresOn: string;
  /** data URL: صورة WebP أو PDF */
  file: string;
  status: ReviewStatus;
  rejectionReason: string | null;
  submittedAt: string;
  reviewedAt: string | null;
};

/** حالة ترخيص المنشأة كما تظهر في اللوحات */
export type LicenseState = "missing" | "pending" | "approved" | "rejected" | "expired";

/** بيانات الترخيص دون الملف (للعرض) */
export type LicenseInfo = Omit<FacilityLicense, "file"> & { fileKind: "image" | "pdf"; expired: boolean };

/** طلب اشتراك أو ترقية ترسله المنشأة مع إيصال التحويل، ويوافق عليه مدير المنصة */
export type SubscriptionRequest = {
  id: string;
  facilityId: string;
  planId: string;
  months: number;
  amountLyd: number;
  /** data URL لإيصال التحويل: صورة WebP أو PDF */
  receipt: string;
  paymentRef: string | null;
  note: string | null;
  status: ReviewStatus;
  rejectionReason: string | null;
  createdAt: string;
  reviewedAt: string | null;
};

export type SubscriptionRequestInfo = Omit<SubscriptionRequest, "receipt"> & { receiptKind: "image" | "pdf" };

/** بيانات التحويل التي تظهر للمنشآت عند طلب الاشتراك (يحررها مدير المنصة) */
export type PaymentSettings = {
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  iban: string | null;
  instructions: string | null;
  updatedAt: string | null;
};

export type PlanFeatures = {
  doctors: boolean;
  max_doctors: number;
  gallery: boolean;
  max_photos: number;
  featured: boolean;
  analytics: boolean;
};

export type Plan = {
  id: string;
  key: PlanKey;
  name: string;
  nameEn: string;
  priceLyd: number;
  features: PlanFeatures;
};

export type Subscription = {
  id: string;
  facilityId: string;
  planId: string;
  startsAt: string;
  endsAt: string;
  status: SubscriptionStatus;
  paymentMethod: PaymentMethod;
  paymentRef: string | null;
  notes: string | null;
  createdAt: string;
};

export type FacilityMember = {
  facilityId: string;
  userId: string;
  role: MemberRole;
};

export type Profile = {
  userId: string;
  email: string;
  fullName: string;
  phone: string | null;
  isSuperAdmin: boolean;
};

export type FacilityEvent = {
  id: string;
  facilityId: string;
  kind: EventKind;
  createdAt: string;
};

/* ===== أشكال العرض العام ===== */

/** بطاقة في القائمة أو علامة على الخريطة */
export type FacilitySummary = {
  id: string;
  slug: string;
  name: string;
  nameEn: string | null;
  type: FacilityType;
  cityName: string;
  cityNameEn: string;
  address: string;
  lat: number;
  lng: number;
  phone: string | null;
  is24_7: boolean;
  hours: WorkingPeriod[];
  /** شارة «مرخّصة»: للمنشأة ترخيص مقبول وساري (بغض النظر عن الباقة) */
  showVerified: boolean;
  featured: boolean;
  /** فترات المناوبة القادمة (للصيدليات فقط، فاضية لغيرها) */
  duties: DutyWindow[];
  /** موجود فقط في نتائج "الأقرب" */
  distanceM?: number;
};

export type DutyWindow = { startsAt: string; endsAt: string };

export type PublicDoctor = {
  id: string;
  slug: string;
  fullName: string;
  fullNameEn: string | null;
  title: string | null;
  photo: string | null;
  bio: string | null;
  specialty: Specialty;
  /** مواعيده في المنشأة الحالية */
  schedules: DoctorSchedule[];
  /** عدد المنشآت الأخرى اللي يخدم فيها */
  otherPlaces: number;
};

/** زيارة دكتور زائر للعرض العام */
export type PublicVisit = {
  id: string;
  startsOn: string;
  endsOn: string;
  visitingFrom: string | null;
  note: string | null;
  doctor: { slug: string; fullName: string; fullNameEn: string | null; title: string | null; specialty: Specialty; photo: string | null };
  facility: {
    slug: string;
    name: string;
    nameEn: string | null;
    type: FacilityType;
    cityName: string;
    cityNameEn: string;
    citySlug: string;
    phone: string | null;
  };
};

/** صفحة الدكتور: كل الأماكن اللي يخدم فيها ومواعيده والزيارات */
export type DoctorDetails = {
  id: string;
  slug: string;
  fullName: string;
  fullNameEn: string | null;
  title: string | null;
  photo: string | null;
  bio: string | null;
  specialty: Specialty;
  places: { facility: FacilitySummary; schedules: DoctorSchedule[] }[];
  visits: PublicVisit[];
  updatedAt: string;
};

/** صفحة المنشأة: يحترم الباقة (الدكاترة والصور تختفي إذا الباقة ما تسمحش) */
export type FacilityDetails = FacilitySummary & {
  phones: string[];
  whatsapp: string | null;
  email: string | null;
  description: string | null;
  coverImage: string | null;
  logo: string | null;
  city: City;
  services: Service[];
  doctors: PublicDoctor[] | null;
  visits: PublicVisit[] | null;
  photos: FacilityPhoto[] | null;
  updatedAt: string;
};

export type ActionResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? { data?: undefined } : { data: T }))
  | { ok: false; error: string; fieldErrors?: Record<string, string> };
