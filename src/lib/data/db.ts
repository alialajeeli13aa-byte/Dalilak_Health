import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  City,
  Doctor,
  DoctorAffiliation,
  DoctorSchedule,
  DoctorVisit,
  Facility,
  FacilityEvent,
  FacilityLicense,
  FacilityMember,
  FacilityPhoto,
  FacilityReport,
  PaymentSettings,
  PharmacyDuty,
  Plan,
  PlanFeatures,
  Profile,
  Service,
  Specialty,
  Subscription,
  SubscriptionRequest,
  WorkingPeriod,
} from "@/types/domain";
import type { FacilityType } from "@/lib/strings";
import { BUCKETS, PRIVATE_FILE_PREFIX, SUPABASE_URL } from "@/lib/supabase/config";
import type { Store } from "./store";

// Supabase هو مخزن البيانات الحقيقي. الخادم يحمّل الجداول مرة عند التشغيل إلى الذاكرة (قراءة سريعة للصفحات)،
// وكل تعديل يُكتب إلى قاعدة البيانات بعد ~150ms: نقارن كل جدول بآخر نسخة كُتبت، ونرسل الصفوف
// الجديدة أو المعدّلة فقط، ونحذف المحذوفة. الملفات (data URLs) تُرفع إلى Storage قبل الكتابة.

type Row = Record<string, unknown>;

const str = (r: Row, k: string): string => (r[k] == null ? "" : String(r[k]));
const nstr = (r: Row, k: string): string | null => (r[k] == null ? null : String(r[k]));
const num = (r: Row, k: string): number => Number(r[k] ?? 0);
const bool = (r: Row, k: string): boolean => r[k] === true;
const iso = (r: Row, k: string): string => new Date(String(r[k])).toISOString();
const niso = (r: Row, k: string): string | null => (r[k] == null ? null : iso(r, k));
/** "09:00:00" → "09:00" */
const hhmm = (r: Row, k: string): string => str(r, k).slice(0, 5);

type Spec<T> = {
  table: string;
  /** أعمدة المفتاح لـ upsert */
  conflict: string;
  /** ترتيب التحميل (يحافظ على ترتيب القوائم كما في التطبيق: المدينة الأولى هي الافتراضية للخريطة) */
  order: { column: string; ascending?: boolean }[];
  /** يُكتب موضع العنصر في القائمة إلى sort_order */
  positional?: boolean;
  key: (x: T) => string;
  get: (s: Store) => T[];
  set: (s: Store, items: T[]) => void;
  toRow: (x: T) => Row;
  fromRow: (r: Row) => T;
  /** حذف صف بمفتاحه */
  match: (x: T) => Row;
  /** تحميل جزء فقط: الصفوف من آخر N يوماً (الأحداث) */
  loadSinceDays?: { column: string; days: number };
};

function spec<T>(s: Spec<T>): Spec<T> {
  return s;
}

const byId = <T extends { id: string }>(x: T) => x.id;
const idMatch = <T extends { id: string }>(x: T) => ({ id: x.id });

const SPECS = {
  cities: spec<City>({
    table: "cities",
    order: [{ column: "sort_order" }, { column: "id" }],
    positional: true,
    conflict: "id",
    key: byId,
    match: idMatch,
    get: (s) => s.cities,
    set: (s, v) => (s.cities = v),
    toRow: (c) => ({ id: c.id, name: c.name, name_en: c.nameEn, slug: c.slug, lat: c.lat, lng: c.lng }),
    fromRow: (r) => ({ id: str(r, "id"), name: str(r, "name"), nameEn: str(r, "name_en"), slug: str(r, "slug"), lat: num(r, "lat"), lng: num(r, "lng") }),
  }),
  services: spec<Service>({
    table: "services",
    order: [{ column: "sort_order" }, { column: "id" }],
    positional: true,
    conflict: "id",
    key: byId,
    match: idMatch,
    get: (s) => s.services,
    set: (s, v) => (s.services = v),
    toRow: (x) => ({ id: x.id, name: x.name, name_en: x.nameEn, slug: x.slug }),
    fromRow: (r) => ({ id: str(r, "id"), name: str(r, "name"), nameEn: str(r, "name_en"), slug: str(r, "slug") }),
  }),
  specialties: spec<Specialty>({
    table: "specialties",
    order: [{ column: "sort_order" }, { column: "id" }],
    positional: true,
    conflict: "id",
    key: byId,
    match: idMatch,
    get: (s) => s.specialties,
    set: (s, v) => (s.specialties = v),
    toRow: (x) => ({ id: x.id, name: x.name, name_en: x.nameEn, slug: x.slug }),
    fromRow: (r) => ({ id: str(r, "id"), name: str(r, "name"), nameEn: str(r, "name_en"), slug: str(r, "slug") }),
  }),
  plans: spec<Plan>({
    table: "plans",
    order: [{ column: "price_lyd" }, { column: "id" }],
    conflict: "id",
    key: byId,
    match: idMatch,
    get: (s) => s.plans,
    set: (s, v) => (s.plans = v),
    toRow: (p) => ({ id: p.id, key: p.key, name: p.name, name_en: p.nameEn, price_lyd: p.priceLyd, features: p.features }),
    fromRow: (r) => ({
      id: str(r, "id"),
      key: str(r, "key") as Plan["key"],
      name: str(r, "name"),
      nameEn: str(r, "name_en"),
      priceLyd: num(r, "price_lyd"),
      features: r.features as PlanFeatures,
    }),
  }),
  facilities: spec<Facility>({
    table: "facilities",
    order: [{ column: "created_at" }, { column: "id" }],
    conflict: "id",
    key: byId,
    match: idMatch,
    get: (s) => s.facilities,
    set: (s, v) => (s.facilities = v),
    toRow: (f) => ({
      id: f.id,
      slug: f.slug,
      name: f.name,
      name_en: f.nameEn,
      name_normalized: f.nameNormalized,
      type: f.type,
      city_id: f.cityId,
      address: f.address,
      lat: f.lat,
      lng: f.lng,
      phones: f.phones,
      whatsapp: f.whatsapp,
      email: f.email,
      description: f.description,
      cover_image: f.coverImage,
      logo: f.logo,
      is_24_7: f.is24_7,
      status: f.status,
      is_verified: f.isVerified,
      is_featured: f.isFeatured,
      created_at: f.createdAt,
      updated_at: f.updatedAt,
    }),
    fromRow: (r) => ({
      id: str(r, "id"),
      slug: str(r, "slug"),
      name: str(r, "name"),
      nameEn: nstr(r, "name_en"),
      nameNormalized: str(r, "name_normalized"),
      type: str(r, "type") as FacilityType,
      cityId: str(r, "city_id"),
      address: str(r, "address"),
      lat: num(r, "lat"),
      lng: num(r, "lng"),
      phones: (r.phones as string[] | null) ?? [],
      whatsapp: nstr(r, "whatsapp"),
      email: nstr(r, "email"),
      description: nstr(r, "description"),
      coverImage: nstr(r, "cover_image"),
      logo: nstr(r, "logo"),
      is24_7: bool(r, "is_24_7"),
      status: str(r, "status") as Facility["status"],
      isVerified: bool(r, "is_verified"),
      isFeatured: bool(r, "is_featured"),
      createdAt: iso(r, "created_at"),
      updatedAt: iso(r, "updated_at"),
    }),
  }),
  facilityServices: spec<{ facilityId: string; serviceId: string }>({
    table: "facility_services",
    order: [{ column: "facility_id" }, { column: "service_id" }],
    conflict: "facility_id,service_id",
    key: (x) => `${x.facilityId}|${x.serviceId}`,
    match: (x) => ({ facility_id: x.facilityId, service_id: x.serviceId }),
    get: (s) => s.facilityServices,
    set: (s, v) => (s.facilityServices = v),
    toRow: (x) => ({ facility_id: x.facilityId, service_id: x.serviceId }),
    fromRow: (r) => ({ facilityId: str(r, "facility_id"), serviceId: str(r, "service_id") }),
  }),
  photos: spec<FacilityPhoto>({
    table: "facility_photos",
    order: [{ column: "facility_id" }, { column: "sort_order" }],
    conflict: "id",
    key: byId,
    match: idMatch,
    get: (s) => s.photos,
    set: (s, v) => (s.photos = v),
    toRow: (p) => ({ id: p.id, facility_id: p.facilityId, url: p.url, sort_order: p.sortOrder }),
    fromRow: (r) => ({ id: str(r, "id"), facilityId: str(r, "facility_id"), url: str(r, "url"), sortOrder: num(r, "sort_order") }),
  }),
  doctors: spec<Doctor>({
    table: "doctors",
    order: [{ column: "created_at" }, { column: "id" }],
    conflict: "id",
    key: byId,
    match: idMatch,
    get: (s) => s.doctors,
    set: (s, v) => (s.doctors = v),
    toRow: (d) => ({
      id: d.id,
      slug: d.slug,
      full_name: d.fullName,
      full_name_en: d.fullNameEn,
      full_name_normalized: d.fullNameNormalized,
      specialty_id: d.specialtyId,
      title: d.title,
      photo: d.photo,
      bio: d.bio,
      owner_facility_id: d.ownerFacilityId,
      created_at: d.createdAt,
      updated_at: d.updatedAt,
    }),
    fromRow: (r) => ({
      id: str(r, "id"),
      slug: str(r, "slug"),
      fullName: str(r, "full_name"),
      fullNameEn: nstr(r, "full_name_en"),
      fullNameNormalized: str(r, "full_name_normalized"),
      specialtyId: str(r, "specialty_id"),
      title: nstr(r, "title"),
      photo: nstr(r, "photo"),
      bio: nstr(r, "bio"),
      ownerFacilityId: str(r, "owner_facility_id"),
      createdAt: iso(r, "created_at"),
      updatedAt: iso(r, "updated_at"),
    }),
  }),
  affiliations: spec<DoctorAffiliation>({
    table: "doctor_affiliations",
    order: [{ column: "created_at" }, { column: "doctor_id" }],
    conflict: "doctor_id,facility_id",
    key: (x) => `${x.doctorId}|${x.facilityId}`,
    match: (x) => ({ doctor_id: x.doctorId, facility_id: x.facilityId }),
    get: (s) => s.affiliations,
    set: (s, v) => (s.affiliations = v),
    toRow: (a) => ({ doctor_id: a.doctorId, facility_id: a.facilityId, is_active: a.isActive }),
    fromRow: (r) => ({ doctorId: str(r, "doctor_id"), facilityId: str(r, "facility_id"), isActive: bool(r, "is_active") }),
  }),
  doctorSchedules: spec<DoctorSchedule>({
    table: "doctor_schedules",
    order: [{ column: "doctor_id" }, { column: "day_of_week" }, { column: "starts_at" }],
    conflict: "id",
    key: byId,
    match: idMatch,
    get: (s) => s.doctorSchedules,
    set: (s, v) => (s.doctorSchedules = v),
    toRow: (x) => ({
      id: x.id,
      doctor_id: x.doctorId,
      facility_id: x.facilityId,
      day_of_week: x.day,
      starts_at: x.startsAt,
      ends_at: x.endsAt,
      note: x.note,
    }),
    fromRow: (r) => ({
      id: str(r, "id"),
      doctorId: str(r, "doctor_id"),
      facilityId: str(r, "facility_id"),
      day: num(r, "day_of_week") as DoctorSchedule["day"],
      startsAt: hhmm(r, "starts_at"),
      endsAt: hhmm(r, "ends_at"),
      note: nstr(r, "note"),
    }),
  }),
  visits: spec<DoctorVisit>({
    table: "doctor_visits",
    order: [{ column: "created_at" }, { column: "id" }],
    conflict: "id",
    key: byId,
    match: idMatch,
    get: (s) => s.visits,
    set: (s, v) => (s.visits = v),
    toRow: (v) => ({
      id: v.id,
      doctor_id: v.doctorId,
      facility_id: v.facilityId,
      starts_on: v.startsOn,
      ends_on: v.endsOn,
      visiting_from: v.visitingFrom,
      note: v.note,
      created_at: v.createdAt,
    }),
    fromRow: (r) => ({
      id: str(r, "id"),
      doctorId: str(r, "doctor_id"),
      facilityId: str(r, "facility_id"),
      startsOn: str(r, "starts_on"),
      endsOn: str(r, "ends_on"),
      visitingFrom: nstr(r, "visiting_from"),
      note: nstr(r, "note"),
      createdAt: iso(r, "created_at"),
    }),
  }),
  duties: spec<PharmacyDuty>({
    table: "pharmacy_duties",
    order: [{ column: "starts_at" }, { column: "id" }],
    conflict: "id",
    key: byId,
    match: idMatch,
    get: (s) => s.duties,
    set: (s, v) => (s.duties = v),
    toRow: (d) => ({ id: d.id, facility_id: d.facilityId, starts_at: d.startsAt, ends_at: d.endsAt }),
    fromRow: (r) => ({ id: str(r, "id"), facilityId: str(r, "facility_id"), startsAt: iso(r, "starts_at"), endsAt: iso(r, "ends_at") }),
  }),
  reports: spec<FacilityReport>({
    table: "facility_reports",
    order: [{ column: "created_at" }, { column: "id" }],
    conflict: "id",
    key: byId,
    match: idMatch,
    get: (s) => s.reports,
    set: (s, v) => (s.reports = v),
    toRow: (x) => ({
      id: x.id,
      facility_id: x.facilityId,
      kind: x.kind,
      report_count: x.count,
      notes: x.notes,
      status: x.status,
      created_at: x.createdAt,
      last_reported_at: x.lastReportedAt,
      resolved_at: x.resolvedAt,
    }),
    fromRow: (r) => ({
      id: str(r, "id"),
      facilityId: str(r, "facility_id"),
      kind: str(r, "kind") as FacilityReport["kind"],
      count: Math.max(1, num(r, "report_count")),
      notes: (r.notes as string[] | null) ?? [],
      status: str(r, "status") as FacilityReport["status"],
      createdAt: iso(r, "created_at"),
      lastReportedAt: r.last_reported_at == null ? iso(r, "created_at") : iso(r, "last_reported_at"),
      resolvedAt: niso(r, "resolved_at"),
    }),
  }),
  profiles: spec<Profile>({
    table: "profiles",
    order: [{ column: "created_at" }, { column: "user_id" }],
    conflict: "user_id",
    key: (p) => p.userId,
    match: (p) => ({ user_id: p.userId }),
    get: (s) => s.profiles,
    set: (s, v) => (s.profiles = v),
    toRow: (p) => ({ user_id: p.userId, email: p.email, full_name: p.fullName, phone: p.phone, is_super_admin: p.isSuperAdmin }),
    fromRow: (r) => ({
      userId: str(r, "user_id"),
      email: str(r, "email"),
      fullName: str(r, "full_name"),
      phone: nstr(r, "phone"),
      isSuperAdmin: bool(r, "is_super_admin"),
    }),
  }),
  members: spec<FacilityMember>({
    table: "facility_members",
    order: [{ column: "created_at" }, { column: "facility_id" }],
    conflict: "facility_id,user_id",
    key: (m) => `${m.facilityId}|${m.userId}`,
    match: (m) => ({ facility_id: m.facilityId, user_id: m.userId }),
    get: (s) => s.members,
    set: (s, v) => (s.members = v),
    toRow: (m) => ({ facility_id: m.facilityId, user_id: m.userId, role: m.role }),
    fromRow: (r) => ({ facilityId: str(r, "facility_id"), userId: str(r, "user_id"), role: str(r, "role") as FacilityMember["role"] }),
  }),
  subscriptions: spec<Subscription>({
    table: "subscriptions",
    order: [{ column: "created_at" }, { column: "id" }],
    conflict: "id",
    key: byId,
    match: idMatch,
    get: (s) => s.subscriptions,
    set: (s, v) => (s.subscriptions = v),
    toRow: (x) => ({
      id: x.id,
      facility_id: x.facilityId,
      plan_id: x.planId,
      starts_at: x.startsAt,
      ends_at: x.endsAt,
      status: x.status,
      payment_method: x.paymentMethod,
      payment_ref: x.paymentRef,
      notes: x.notes,
      created_at: x.createdAt,
    }),
    fromRow: (r) => ({
      id: str(r, "id"),
      facilityId: str(r, "facility_id"),
      planId: str(r, "plan_id"),
      startsAt: iso(r, "starts_at"),
      endsAt: iso(r, "ends_at"),
      status: str(r, "status") as Subscription["status"],
      paymentMethod: str(r, "payment_method") as Subscription["paymentMethod"],
      paymentRef: nstr(r, "payment_ref"),
      notes: nstr(r, "notes"),
      createdAt: iso(r, "created_at"),
    }),
  }),
  subscriptionRequests: spec<SubscriptionRequest>({
    table: "subscription_requests",
    order: [{ column: "created_at" }, { column: "id" }],
    conflict: "id",
    key: byId,
    match: idMatch,
    get: (s) => s.subscriptionRequests,
    set: (s, v) => (s.subscriptionRequests = v),
    toRow: (x) => ({
      id: x.id,
      facility_id: x.facilityId,
      plan_id: x.planId,
      months: x.months,
      amount_lyd: x.amountLyd,
      receipt_path: x.receipt,
      payment_ref: x.paymentRef,
      note: x.note,
      status: x.status,
      rejection_reason: x.rejectionReason,
      created_at: x.createdAt,
      reviewed_at: x.reviewedAt,
    }),
    fromRow: (r) => ({
      id: str(r, "id"),
      facilityId: str(r, "facility_id"),
      planId: str(r, "plan_id"),
      months: num(r, "months"),
      amountLyd: num(r, "amount_lyd"),
      receipt: str(r, "receipt_path"),
      paymentRef: nstr(r, "payment_ref"),
      note: nstr(r, "note"),
      status: str(r, "status") as SubscriptionRequest["status"],
      rejectionReason: nstr(r, "rejection_reason"),
      createdAt: iso(r, "created_at"),
      reviewedAt: niso(r, "reviewed_at"),
    }),
  }),
  licenses: spec<FacilityLicense>({
    table: "facility_licenses",
    order: [{ column: "submitted_at" }, { column: "id" }],
    conflict: "id",
    key: byId,
    match: idMatch,
    get: (s) => s.licenses,
    set: (s, v) => (s.licenses = v),
    toRow: (l) => ({
      id: l.id,
      facility_id: l.facilityId,
      number: l.number,
      authority: l.authority,
      expires_on: l.expiresOn,
      file_path: l.file,
      status: l.status,
      rejection_reason: l.rejectionReason,
      submitted_at: l.submittedAt,
      reviewed_at: l.reviewedAt,
    }),
    fromRow: (r) => ({
      id: str(r, "id"),
      facilityId: str(r, "facility_id"),
      number: str(r, "number"),
      authority: str(r, "authority"),
      expiresOn: str(r, "expires_on"),
      file: str(r, "file_path"),
      status: str(r, "status") as FacilityLicense["status"],
      rejectionReason: nstr(r, "rejection_reason"),
      submittedAt: iso(r, "submitted_at"),
      reviewedAt: niso(r, "reviewed_at"),
    }),
  }),
  events: spec<FacilityEvent>({
    table: "facility_events",
    order: [{ column: "created_at" }, { column: "id" }],
    conflict: "id",
    key: byId,
    match: idMatch,
    get: (s) => s.events,
    set: (s, v) => (s.events = v),
    toRow: (e) => ({ id: e.id, facility_id: e.facilityId, kind: e.kind, created_at: e.createdAt }),
    fromRow: (r) => ({ id: str(r, "id"), facilityId: str(r, "facility_id"), kind: str(r, "kind") as FacilityEvent["kind"], createdAt: iso(r, "created_at") }),
    // الإحصائيات تعرض حتى 90 يوماً
    loadSinceDays: { column: "created_at", days: 120 },
  }),
};

type SpecName = keyof typeof SPECS;

/** ترتيب الكتابة: الجداول الأصلية قبل التابعة (والحذف بالعكس) */
const ORDER: SpecName[] = [
  "cities",
  "services",
  "specialties",
  "plans",
  "facilities",
  "facilityServices",
  "photos",
  "doctors",
  "affiliations",
  "doctorSchedules",
  "visits",
  "duties",
  "reports",
  "profiles",
  "members",
  "subscriptions",
  "subscriptionRequests",
  "licenses",
  "events",
];

/* ===== التحميل ===== */

const PAGE = 1000;

async function fetchAll(db: SupabaseClient, name: SpecName): Promise<Row[]> {
  const s = SPECS[name] as Spec<unknown>;
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    let q = db.from(s.table).select("*");
    if (s.loadSinceDays) q = q.gte(s.loadSinceDays.column, new Date(Date.now() - s.loadSinceDays.days * 86_400_000).toISOString());
    for (const o of s.order) q = q.order(o.column, { ascending: o.ascending ?? true });
    const { data, error } = await q.range(from, from + PAGE - 1);
    if (error) throw new Error(`تحميل ${s.table}: ${error.message}`);
    rows.push(...(data as Row[]));
    if (!data || data.length < PAGE) break;
  }
  return rows;
}

async function fetchHours(db: SupabaseClient): Promise<Map<string, WorkingPeriod[]>> {
  const hours = new Map<string, WorkingPeriod[]>();
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from("working_hours")
      .select("facility_id, day_of_week, opens_at, closes_at, is_closed")
      .order("facility_id")
      .order("day_of_week")
      .order("opens_at")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`تحميل working_hours: ${error.message}`);
    for (const r of data as Row[]) {
      const list = hours.get(str(r, "facility_id")) ?? [];
      list.push({
        day: num(r, "day_of_week") as WorkingPeriod["day"],
        opensAt: hhmm(r, "opens_at"),
        closesAt: hhmm(r, "closes_at"),
        isClosed: bool(r, "is_closed"),
      });
      hours.set(str(r, "facility_id"), list);
    }
    if (!data || data.length < PAGE) break;
  }
  return hours;
}

async function fetchPaymentSettings(db: SupabaseClient): Promise<PaymentSettings> {
  const { data, error } = await db.from("payment_settings").select("*").eq("id", 1).maybeSingle();
  if (error) throw new Error(`تحميل payment_settings: ${error.message}`);
  const r = (data ?? {}) as Row;
  return {
    bankName: str(r, "bank_name"),
    accountHolder: str(r, "account_holder"),
    accountNumber: str(r, "account_number"),
    iban: nstr(r, "iban"),
    instructions: nstr(r, "instructions"),
    updatedAt: niso(r, "updated_at"),
  };
}

/** يحمّل كل البيانات من Supabase (الملفات تبقى في Storage وتُجلب عند الطلب) */
export async function loadStoreFromDb(db: SupabaseClient): Promise<Store> {
  const [lists, hours, paymentSettings] = await Promise.all([
    Promise.all(ORDER.map(async (name) => [name, (await fetchAll(db, name)).map((r) => (SPECS[name] as Spec<unknown>).fromRow(r))] as const)),
    fetchHours(db),
    fetchPaymentSettings(db),
  ]);
  const store = {
    hours,
    paymentSettings,
    users: [],
    sessions: new Map(),
  } as unknown as Store;
  for (const [name, items] of lists) (SPECS[name] as Spec<unknown>).set(store, items);
  return store;
}

/* ===== الكتابة ===== */

/** آخر نسخة كُتبت لكل جدول: مفتاح الصف ← JSON */
export type Snapshot = Map<string, Map<string, string>>;

function tableState<T>(s: Spec<T>, store: Store): Map<string, string> {
  return new Map(s.get(store).map((x) => [s.key(x), JSON.stringify(x)]));
}

export function snapshotOf(store: Store): Snapshot {
  const snap: Snapshot = new Map();
  for (const name of ORDER) snap.set(name, tableState(SPECS[name] as Spec<unknown>, store));
  snap.set("hours", new Map([...store.hours].map(([k, v]) => [k, JSON.stringify(v)])));
  snap.set("paymentSettings", new Map([["1", JSON.stringify(store.paymentSettings)]]));
  return snap;
}

/* --- الملفات: data URL ← Storage --- */

const MIME_EXT: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/svg+xml": "svg",
  "application/pdf": "pdf",
};

/** data:{mime}[;charset=…][;base64],{payload} */
function parseDataUrl(value: string): { mime: string; bytes: Buffer } | null {
  const m = /^data:([^;,]+)((?:;[^;,]+)*),([\s\S]*)$/.exec(value);
  if (!m) return null;
  const isBase64 = m[2].split(";").includes("base64");
  return { mime: m[1], bytes: isBase64 ? Buffer.from(m[3], "base64") : Buffer.from(decodeURIComponent(m[3]), "utf8") };
}

async function upload(db: SupabaseClient, bucket: string, path: string, dataUrl: string): Promise<boolean> {
  const parsed = parseDataUrl(dataUrl);
  if (!parsed) return false;
  const { error } = await db.storage.from(bucket).upload(`${path}.${MIME_EXT[parsed.mime] ?? "bin"}`, parsed.bytes, {
    contentType: parsed.mime,
    upsert: true,
  });
  if (error) throw new Error(`رفع ${bucket}/${path}: ${error.message}`);
  return true;
}

function publicUrl(path: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKETS.media}/${path}`;
}

/** رفع الملفات الجديدة (ما زالت data URL) واستبدالها بمسارها في Storage، قبل كتابة الصفوف */
async function moveFilesToStorage(db: SupabaseClient, store: Store): Promise<void> {
  const tag = () => Date.now().toString(36);
  const media = async (facilityId: string, name: string, value: string | null): Promise<string | null> => {
    if (!value?.startsWith("data:")) return value;
    const ext = MIME_EXT[parseDataUrl(value)?.mime ?? ""] ?? "bin";
    const path = `${facilityId}/${name}-${tag()}`;
    if (!(await upload(db, BUCKETS.media, path, value))) return value;
    return publicUrl(`${path}.${ext}`);
  };
  const privateFile = async (bucket: string, facilityId: string, id: string, value: string): Promise<string> => {
    if (!value.startsWith("data:")) return value;
    const ext = MIME_EXT[parseDataUrl(value)?.mime ?? ""] ?? "bin";
    if (!(await upload(db, bucket, `${facilityId}/${id}`, value))) return value;
    return `${PRIVATE_FILE_PREFIX}${bucket}/${facilityId}/${id}.${ext}`;
  };

  for (const f of store.facilities) {
    f.logo = await media(f.id, "logo", f.logo);
    f.coverImage = await media(f.id, "cover", f.coverImage);
  }
  for (const p of store.photos) p.url = (await media(p.facilityId, `photo-${p.id}`, p.url)) ?? p.url;
  for (const d of store.doctors) d.photo = await media(d.ownerFacilityId, `doctor-${d.id}`, d.photo);
  for (const l of store.licenses) l.file = await privateFile(BUCKETS.licenses, l.facilityId, l.id, l.file);
  for (const r of store.subscriptionRequests) r.receipt = await privateFile(BUCKETS.receipts, r.facilityId, r.id, r.receipt);
}

/** مسار ملف عام في حاويتنا (لحذفه عند حذف الصورة) */
function mediaPathOf(url: string | null | undefined): string | null {
  const prefix = `${SUPABASE_URL}/storage/v1/object/public/${BUCKETS.media}/`;
  return url?.startsWith(prefix) ? url.slice(prefix.length) : null;
}

async function check(label: string, p: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await p;
  if (error) throw new Error(`${label}: ${error.message}`);
}

export type WriteResult = {
  /** النسخة المكتوبة فعلاً: الصفوف التي فشلت تبقى على قيمتها السابقة فتُعاد محاولتها */
  snapshot: Snapshot;
  errors: string[];
};

/**
 * يكتب الفرق بين المخزن وآخر نسخة كُتبت.
 * - الصف الذي يفشل لا يوقف البقية: تُعاد محاولته لاحقاً وحده.
 * - تفعيل منشأة يُكتب بعد التراخيص، لأن قاعدة البيانات ترفض التفعيل دون ترخيص مقبول (guard_facility_admin_fields).
 */
export async function writeChanges(db: SupabaseClient, store: Store, prev: Snapshot): Promise<WriteResult> {
  await moveFilesToStorage(db, store);
  const next = snapshotOf(store);
  const errors: string[] = [];
  const failed = new Map<string, Set<string>>();
  const markFailed = (table: string, key: string, message: string) => {
    if (!failed.has(table)) failed.set(table, new Set());
    failed.get(table)?.add(key);
    errors.push(message);
  };
  const deletions: (() => Promise<void>)[] = [];
  const removedMedia: string[] = [];
  const activations: { id: string; key: string }[] = [];

  for (const name of ORDER) {
    const s = SPECS[name] as Spec<unknown>;
    const before = prev.get(name) ?? new Map<string, string>();
    const after = next.get(name) ?? new Map<string, string>();
    const list = s.get(store);
    const items = new Map(list.map((x) => [s.key(x), x]));
    const position = new Map(list.map((x, i) => [s.key(x), i]));
    const changed = [...after]
      .filter(([k, v]) => before.get(k) !== v)
      .map(([k]) => ({ key: k, row: s.positional ? { ...s.toRow(items.get(k)), sort_order: position.get(k) ?? 0 } : s.toRow(items.get(k)) }));

    if (name === "facilities") {
      for (const c of changed) {
        const old = before.get(c.key);
        const oldStatus = old ? (JSON.parse(old) as Facility).status : "pending";
        if (c.row.status === "active" && oldStatus !== "active") {
          activations.push({ id: String(c.row.id), key: c.key });
          c.row = { ...c.row, status: oldStatus };
        }
      }
    }

    for (let i = 0; i < changed.length; i += 500) {
      const batch = changed.slice(i, i + 500);
      const { error } = await db.from(s.table).upsert(batch.map((c) => c.row), { onConflict: s.conflict });
      if (!error) continue;
      // الدفعة فشلت: نكتب صفاً صفاً لنعرف الصف المرفوض ونمرّر البقية
      for (const c of batch) {
        const r = await db.from(s.table).upsert(c.row, { onConflict: s.conflict });
        if (r.error) markFailed(name, c.key, `كتابة ${s.table} (${c.key}): ${r.error.message}`);
      }
    }

    const removed = [...before.keys()].filter((k) => !after.has(k));
    if (removed.length) {
      deletions.push(async () => {
        for (const k of removed) {
          const x = JSON.parse(before.get(k) as string) as unknown;
          let q = db.from(s.table).delete();
          for (const [col, val] of Object.entries(s.match(x))) q = q.eq(col, val as string);
          const r = await q;
          if (r.error) markFailed(name, k, `حذف ${s.table} (${k}): ${r.error.message}`);
          else if (name === "photos") removedMedia.push(mediaPathOf((x as FacilityPhoto).url) ?? "");
        }
      });
    }
  }

  // التفعيل بعد كتابة التراخيص
  for (const a of activations) {
    const r = await db.from("facilities").update({ status: "active" }).eq("id", a.id);
    if (r.error) markFailed("facilities", a.key, `تفعيل منشأة (${a.id}): ${r.error.message}`);
  }

  // ساعات العمل: تُستبدل فترات المنشأة كاملة عند تغيّرها
  const hoursBefore = prev.get("hours") ?? new Map<string, string>();
  const hoursAfter = next.get("hours") ?? new Map<string, string>();
  for (const [facilityId, json] of hoursAfter) {
    if (hoursBefore.get(facilityId) === json) continue;
    try {
      await check("حذف working_hours", db.from("working_hours").delete().eq("facility_id", facilityId));
      const periods = JSON.parse(json) as WorkingPeriod[];
      if (periods.length) {
        await check(
          "كتابة working_hours",
          db.from("working_hours").insert(
            periods.map((p) => ({ facility_id: facilityId, day_of_week: p.day, opens_at: p.opensAt, closes_at: p.closesAt, is_closed: p.isClosed })),
          ),
        );
      }
    } catch (e) {
      markFailed("hours", facilityId, (e as Error).message);
    }
  }
  for (const facilityId of hoursBefore.keys()) {
    if (hoursAfter.has(facilityId)) continue;
    const r = await db.from("working_hours").delete().eq("facility_id", facilityId);
    if (r.error) markFailed("hours", facilityId, `حذف working_hours: ${r.error.message}`);
  }

  // بيانات الدفع (صف واحد)
  if (prev.get("paymentSettings")?.get("1") !== next.get("paymentSettings")?.get("1")) {
    const p = store.paymentSettings;
    const r = await db.from("payment_settings").upsert({
      id: 1,
      bank_name: p.bankName,
      account_holder: p.accountHolder,
      account_number: p.accountNumber,
      iban: p.iban,
      instructions: p.instructions,
      updated_at: p.updatedAt,
    });
    if (r.error) markFailed("paymentSettings", "1", `كتابة payment_settings: ${r.error.message}`);
  }

  // الحذف: التابعة قبل الأصلية
  for (const del of deletions.reverse()) await del();
  const paths = removedMedia.filter(Boolean);
  if (paths.length) await db.storage.from(BUCKETS.media).remove(paths);

  // الصفوف الفاشلة تبقى على قيمتها السابقة في النسخة المكتوبة، فتظهر كتغيير في المحاولة التالية
  for (const [table, keys] of failed) {
    const target = next.get(table);
    if (!target) continue;
    for (const k of keys) {
      const v = prev.get(table)?.get(k);
      if (v === undefined) target.delete(k);
      else target.set(k, v);
    }
  }
  return { snapshot: next, errors };
}

/* ===== الملفات الخاصة عند الطلب ===== */

/** يرجع الملف كـ data URL (ملف قديم محفوظ كـ data URL يرجع كما هو) */
export async function readPrivateFile(db: SupabaseClient, ref: string): Promise<string | null> {
  if (ref.startsWith("data:")) return ref;
  if (!ref.startsWith(PRIVATE_FILE_PREFIX)) return null;
  const [bucket, ...rest] = ref.slice(PRIVATE_FILE_PREFIX.length).split("/");
  const { data, error } = await db.storage.from(bucket).download(rest.join("/"));
  if (error || !data) return null;
  const ext = ref.split(".").pop() ?? "";
  const mime = data.type || Object.entries(MIME_EXT).find(([, e]) => e === ext)?.[0] || "application/octet-stream";
  return `data:${mime};base64,${Buffer.from(await data.arrayBuffer()).toString("base64")}`;
}
