import "server-only";
import type {
  ActionResult,
  DayOfWeek,
  EventKind,
  Facility,
  FacilityStatus,
  PlanFeatures,
  Profile,
  ReportKind,
  WorkingPeriod,
} from "@/types/domain";
import type { FacilityType } from "@/lib/strings";
import { normalizeArabic, slugify } from "@/lib/arabic";
import { addDays, tripoliIso } from "@/lib/hours";
import { canManageFacility, changeOwnPassword, createAccount, setAccountPassword, verifyAccountPassword } from "@/lib/auth";
import { msg } from "@/i18n";
import { randomInt } from "node:crypto";
import { flushStore, getStore, newId, persistStore } from "./store";
import { latestLicense, paymentConfigured, planFor, validLicense } from "./queries";

// كل تعديل يمر من هنا. الشروط هنا تعكس سياسات RLS في CLAUDE.md §6،
// وستُطبّق في قاعدة البيانات أيضاً عند ربط Supabase.
// الأخطاء تُرجع كمفاتيح رسائل (messages.*) وتُترجم في الواجهة.
// كل تعديل ناجح يُحفظ في الملف عبر persistStore().

type Fail = Extract<ActionResult, { ok: false }>;
const fail = (error: string): Fail => ({ ok: false, error });
const ok = { ok: true } as const;

/** نجاح مع حفظ البيانات (للتعديلات اللي ما تمرش على touch) */
function saved(): typeof ok {
  persistStore();
  return ok;
}

const NO_ACCESS = fail("noAccess");
const ADMIN_ONLY = fail("adminOnly");

function findFacility(facilityId: string): Facility | undefined {
  return getStore().facilities.find((f) => f.id === facilityId);
}

function touch(f: Facility) {
  f.updatedAt = new Date().toISOString();
  persistStore();
}

function uniqueSlug(name: string, exceptId?: string): string {
  const base = slugify(name);
  const taken = new Set(getStore().facilities.filter((f) => f.id !== exceptId).map((f) => f.slug));
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}

/* ===== التسجيل ===== */

export async function registerFacility(input: {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  facilityName: string;
  facilityType: FacilityType;
  cityId: string;
  address: string;
  lat: number;
  lng: number;
  licenseNumber: string;
  licenseAuthority: string;
  licenseExpiresOn: string;
  licenseFile: string;
}): Promise<ActionResult<{ userId: string; facilityId: string }>> {
  const s = getStore();
  const city = s.cities.find((c) => c.id === input.cityId);
  if (!city) return { ok: false, error: "chooseFromList", fieldErrors: { cityId: "chooseFromList" } };
  const account = await createAccount(input.email, input.password);
  if (!account.ok) {
    return account.error === "emailTaken"
      ? { ok: false, error: "emailTaken", fieldErrors: { email: "emailTakenShort" } }
      : { ok: false, error: "network" };
  }

  const userId = account.userId;
  const facilityId = newId();
  const now = new Date().toISOString();

  s.profiles.push({ userId, email: input.email, fullName: input.fullName, phone: input.phone, isSuperAdmin: false });
  s.facilities.push({
    id: facilityId,
    slug: uniqueSlug(input.facilityName),
    name: input.facilityName,
    nameEn: null,
    nameNormalized: normalizeArabic(input.facilityName),
    type: input.facilityType,
    cityId: city.id,
    address: input.address,
    lat: input.lat,
    lng: input.lng,
    phones: [input.phone],
    whatsapp: input.phone.startsWith("09") ? input.phone : null,
    email: input.email,
    description: null,
    coverImage: null,
    logo: null,
    is24_7: false,
    status: "pending",
    isVerified: false,
    isFeatured: false,
    createdAt: now,
    updatedAt: now,
  });
  s.hours.set(facilityId, []);
  s.members.push({ facilityId, userId, role: "owner" });
  // الترخيص إجباري: يدخل قيد المراجعة مع المنشأة
  s.licenses.push({
    id: newId(),
    facilityId,
    number: input.licenseNumber,
    authority: input.licenseAuthority,
    expiresOn: input.licenseExpiresOn,
    file: input.licenseFile,
    status: "pending",
    rejectionReason: null,
    submittedAt: now,
    reviewedAt: null,
  });
  // الحساب الجديد يدخل مباشرة بعد التسجيل، فيجب أن تكون بياناته محفوظة قبل الرد
  await flushStore();
  return { ok: true, data: { userId, facilityId } };
}

/* ===== بيانات المنشأة ===== */

export function updateFacilityProfile(
  actor: Profile,
  facilityId: string,
  data: {
    name: string;
    nameEn: string | null;
    type: FacilityType;
    cityId: string;
    address: string;
    lat: number;
    lng: number;
    phones: string[];
    whatsapp: string | null;
    email: string | null;
    description: string | null;
  },
): ActionResult<{ slug: string; previousSlug: string }> {
  const f = findFacility(facilityId);
  if (!f || !canManageFacility(actor, facilityId)) return NO_ACCESS;
  if (!getStore().cities.some((c) => c.id === data.cityId)) return fail("chooseFromList");

  const previousSlug = f.slug;
  // الرابط يتغير فقط قبل التفعيل، باش الروابط المنشورة ما تنكسرش
  if (f.status === "pending" && data.name !== f.name) f.slug = uniqueSlug(data.name, f.id);
  Object.assign(f, { ...data, phones: [...new Set(data.phones)], nameNormalized: normalizeArabic(data.name) });
  touch(f);
  return { ok: true, data: { slug: f.slug, previousSlug } };
}

export function setFacilityImage(
  actor: Profile,
  facilityId: string,
  field: "logo" | "coverImage",
  url: string | null,
): ActionResult {
  const f = findFacility(facilityId);
  if (!f || !canManageFacility(actor, facilityId)) return NO_ACCESS;
  f[field] = url;
  touch(f);
  return ok;
}

export function updateHours(
  actor: Profile,
  facilityId: string,
  data: { is24_7: boolean; days: { day: number; closed: boolean; periods: { opensAt: string; closesAt: string }[] }[] },
): ActionResult {
  const f = findFacility(facilityId);
  if (!f || !canManageFacility(actor, facilityId)) return NO_ACCESS;

  const periods = data.days.flatMap<WorkingPeriod>((d) => {
    const day = d.day as DayOfWeek;
    if (d.closed) return [{ day, opensAt: "00:00", closesAt: "00:00", isClosed: true }];
    return d.periods.map((p) => ({ day, opensAt: p.opensAt, closesAt: p.closesAt, isClosed: false }));
  });
  getStore().hours.set(facilityId, periods);
  f.is24_7 = data.is24_7;
  touch(f);
  return ok;
}

export function updateServices(actor: Profile, facilityId: string, serviceIds: string[]): ActionResult {
  const f = findFacility(facilityId);
  if (!f || !canManageFacility(actor, facilityId)) return NO_ACCESS;
  const s = getStore();
  const valid = new Set(s.services.map((x) => x.id));
  s.facilityServices = [
    ...s.facilityServices.filter((x) => x.facilityId !== facilityId),
    ...[...new Set(serviceIds)].filter((id) => valid.has(id)).map((serviceId) => ({ facilityId, serviceId })),
  ];
  touch(f);
  return ok;
}

/* ===== الدكاترة (حسب الباقة) ===== */

function doctorsAllowed(facilityId: string): { allowed: boolean; max: number } {
  const features = planFor(facilityId, new Date()).features;
  return { allowed: features.doctors, max: features.max_doctors };
}

const DOCTORS_LOCKED = fail("doctorsLocked");

function uniqueDoctorSlug(name: string, exceptId?: string): string {
  const base = slugify(name);
  const taken = new Set(getStore().doctors.filter((d) => d.id !== exceptId).map((d) => d.slug));
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}

function affiliationCount(facilityId: string): number {
  return getStore().affiliations.filter((a) => a.facilityId === facilityId).length;
}

/** المنشأة المالكة لملف الدكتور (أو مدير المنصة) هي اللي تعدّل الاسم والتخصص والصورة */
function canEditDoctorProfile(actor: Profile, doctorId: string): boolean {
  const d = getStore().doctors.find((x) => x.id === doctorId);
  return Boolean(d && (actor.isSuperAdmin || canManageFacility(actor, d.ownerFacilityId)));
}

export function saveDoctor(
  actor: Profile,
  facilityId: string,
  doctorId: string | null,
  data: {
    fullName: string;
    fullNameEn: string | null;
    specialtyId: string;
    title: string | null;
    bio: string | null;
    isActive: boolean;
    schedules: { day: number; startsAt: string; endsAt: string; note: string | null }[];
  },
): ActionResult<{ id: string }> {
  const f = findFacility(facilityId);
  if (!f || !canManageFacility(actor, facilityId)) return NO_ACCESS;
  const { allowed, max } = doctorsAllowed(facilityId);
  if (!allowed) return DOCTORS_LOCKED;

  const s = getStore();
  if (!s.specialties.some((x) => x.id === data.specialtyId)) return fail("chooseFromList");
  const now = new Date().toISOString();
  const { schedules, isActive, ...profile } = data;

  let id = doctorId;
  if (id) {
    const affiliation = s.affiliations.find((a) => a.doctorId === id && a.facilityId === facilityId);
    const d = s.doctors.find((x) => x.id === id);
    if (!affiliation || !d) return fail("doctorNotLinked");
    affiliation.isActive = isActive;
    // البيانات الأساسية تتعدّل فقط من المنشأة المالكة للملف
    if (canEditDoctorProfile(actor, d.id)) {
      Object.assign(d, { ...profile, fullNameNormalized: normalizeArabic(profile.fullName), updatedAt: now });
    }
  } else {
    if (affiliationCount(facilityId) >= max) return fail(msg("maxDoctorsReached", max));
    id = newId();
    s.doctors.push({
      id,
      slug: uniqueDoctorSlug(profile.fullName),
      ...profile,
      fullNameNormalized: normalizeArabic(profile.fullName),
      photo: null,
      ownerFacilityId: facilityId,
      createdAt: now,
      updatedAt: now,
    });
    s.affiliations.push({ doctorId: id, facilityId, isActive });
  }

  const doctor = id;
  s.doctorSchedules = [
    ...s.doctorSchedules.filter((x) => !(x.doctorId === doctor && x.facilityId === facilityId)),
    ...schedules.map((x) => ({
      id: newId(),
      doctorId: doctor,
      facilityId,
      day: x.day as DayOfWeek,
      startsAt: x.startsAt,
      endsAt: x.endsAt,
      note: x.note,
    })),
  ];
  touch(f);
  return { ok: true, data: { id: doctor } };
}

/** ربط دكتور موجود في المنصة بمنشأتك (دكتور يخدم في أكثر من مكان) */
export function linkDoctor(actor: Profile, facilityId: string, doctorId: string): ActionResult {
  const f = findFacility(facilityId);
  if (!f || !canManageFacility(actor, facilityId)) return NO_ACCESS;
  const { allowed, max } = doctorsAllowed(facilityId);
  if (!allowed) return DOCTORS_LOCKED;
  const s = getStore();
  if (!s.doctors.some((d) => d.id === doctorId)) return fail("doctorNotFound");
  if (s.affiliations.some((a) => a.doctorId === doctorId && a.facilityId === facilityId)) return fail("doctorAlreadyLinked");
  if (affiliationCount(facilityId) >= max) return fail(msg("maxDoctorsReached", max));
  s.affiliations.push({ doctorId, facilityId, isActive: true });
  touch(f);
  return ok;
}

/**
 * فك ارتباط الدكتور بمنشأتك ومسح مواعيده عندك.
 * إذا ما عادش مرتبط بأي مكان وما عندهش زيارات، ينمسح ملفه. وإذا كانت منشأتك المالكة، الملكية تنتقل لمنشأة ثانية.
 */
export function unlinkDoctor(actor: Profile, facilityId: string, doctorId: string): ActionResult {
  const f = findFacility(facilityId);
  if (!f || !canManageFacility(actor, facilityId)) return NO_ACCESS;
  const s = getStore();
  s.affiliations = s.affiliations.filter((a) => !(a.doctorId === doctorId && a.facilityId === facilityId));
  s.doctorSchedules = s.doctorSchedules.filter((x) => !(x.doctorId === doctorId && x.facilityId === facilityId));

  const d = s.doctors.find((x) => x.id === doctorId);
  if (d) {
    const remaining = s.affiliations.filter((a) => a.doctorId === doctorId);
    const hasVisits = s.visits.some((v) => v.doctorId === doctorId);
    if (remaining.length === 0 && !hasVisits) {
      s.doctors = s.doctors.filter((x) => x.id !== doctorId);
    } else if (d.ownerFacilityId === facilityId && remaining[0]) {
      d.ownerFacilityId = remaining[0].facilityId;
    }
  }
  touch(f);
  return ok;
}

export function setDoctorPhoto(actor: Profile, facilityId: string, doctorId: string, url: string | null): ActionResult {
  if (!canManageFacility(actor, facilityId)) return NO_ACCESS;
  if (!doctorsAllowed(facilityId).allowed) return fail("doctorsLocked");
  if (!canEditDoctorProfile(actor, doctorId)) return fail("doctorPhotoOwnerOnly");
  const d = getStore().doctors.find((x) => x.id === doctorId);
  if (!d) return fail("doctorNotFound");
  d.photo = url;
  d.updatedAt = new Date().toISOString();
  return saved();
}

/* ===== الدكاترة الزائرين ===== */

export function saveVisit(
  actor: Profile,
  facilityId: string,
  visitId: string | null,
  data: {
    doctor: { existingId: string } | { fullName: string; fullNameEn: string | null; specialtyId: string; title: string | null };
    startsOn: string;
    endsOn: string;
    visitingFrom: string | null;
    note: string | null;
  },
): ActionResult {
  const f = findFacility(facilityId);
  if (!f || !canManageFacility(actor, facilityId)) return NO_ACCESS;
  if (!doctorsAllowed(facilityId).allowed) return DOCTORS_LOCKED;
  if (data.endsOn < data.startsOn) return { ok: false, error: "endBeforeStart", fieldErrors: { endsOn: "endBeforeStart" } };

  const s = getStore();
  const now = new Date().toISOString();
  let doctorId: string;
  if ("existingId" in data.doctor) {
    const existing = s.doctors.find((d) => d.id === (data.doctor as { existingId: string }).existingId);
    if (!existing) return fail("doctorNotFound");
    doctorId = existing.id;
  } else {
    if (!s.specialties.some((x) => x.id === (data.doctor as { specialtyId: string }).specialtyId)) return fail("chooseFromList");
    doctorId = newId();
    s.doctors.push({
      id: doctorId,
      slug: uniqueDoctorSlug(data.doctor.fullName),
      fullName: data.doctor.fullName,
      fullNameEn: data.doctor.fullNameEn,
      fullNameNormalized: normalizeArabic(data.doctor.fullName),
      specialtyId: data.doctor.specialtyId,
      title: data.doctor.title,
      photo: null,
      bio: null,
      ownerFacilityId: facilityId,
      createdAt: now,
      updatedAt: now,
    });
  }

  const fields = { doctorId, startsOn: data.startsOn, endsOn: data.endsOn, visitingFrom: data.visitingFrom, note: data.note };
  if (visitId) {
    const visit = s.visits.find((v) => v.id === visitId && v.facilityId === facilityId);
    if (!visit) return fail("visitNotFound");
    Object.assign(visit, fields);
  } else {
    s.visits.push({ id: newId(), facilityId, createdAt: now, ...fields });
  }
  touch(f);
  return ok;
}

export function deleteVisit(actor: Profile, facilityId: string, visitId: string): ActionResult {
  const f = findFacility(facilityId);
  if (!f || !canManageFacility(actor, facilityId)) return NO_ACCESS;
  const s = getStore();
  const visit = s.visits.find((v) => v.id === visitId && v.facilityId === facilityId);
  if (!visit) return fail("visitNotFound");
  s.visits = s.visits.filter((v) => v.id !== visitId);
  // دكتور زائر بدون أي ارتباط ثاني ينمسح ملفه
  const stillUsed = s.affiliations.some((a) => a.doctorId === visit.doctorId) || s.visits.some((v) => v.doctorId === visit.doctorId);
  if (!stillUsed) s.doctors = s.doctors.filter((d) => d.id !== visit.doctorId);
  touch(f);
  return ok;
}

/* ===== مناوبات الصيدليات ===== */

/** يضيف مناوبة لكل تاريخ. إذا وقت النهاية قبل البداية، المناوبة تكمّل لليوم التالي */
export function addDuties(
  actor: Profile,
  facilityId: string,
  data: { dates: string[]; startTime: string; endTime: string },
): ActionResult<{ added: number }> {
  const f = findFacility(facilityId);
  if (!f || !canManageFacility(actor, facilityId)) return NO_ACCESS;
  if (f.type !== "pharmacy") return fail("dutiesPharmacyOnly");
  const s = getStore();
  let added = 0;
  for (const date of new Set(data.dates)) {
    const startsAt = tripoliIso(date, data.startTime);
    const endDate = data.endTime <= data.startTime ? addDays(date, 1) : date;
    const endsAt = tripoliIso(endDate, data.endTime);
    const overlaps = s.duties.some(
      (d) => d.facilityId === facilityId && Date.parse(d.startsAt) < Date.parse(endsAt) && Date.parse(startsAt) < Date.parse(d.endsAt),
    );
    if (overlaps) continue;
    s.duties.push({ id: newId(), facilityId, startsAt, endsAt });
    added++;
  }
  if (added > 0) touch(f);
  return { ok: true, data: { added } };
}

export function deleteDuty(actor: Profile, dutyId: string): ActionResult<{ facilityId: string }> {
  const s = getStore();
  const duty = s.duties.find((d) => d.id === dutyId);
  if (!duty) return fail("dutyNotFound");
  if (!canManageFacility(actor, duty.facilityId)) return NO_ACCESS;
  s.duties = s.duties.filter((d) => d.id !== dutyId);
  persistStore();
  return { ok: true, data: { facilityId: duty.facilityId } };
}

/* ===== البلاغات و"آخر تحديث" ===== */

export const REPORT_MAX_NOTES = 5;

/**
 * بلاغ من زائر، بدون أي بيانات شخصية. بلاغ مفتوح واحد لكل (منشأة، نوع):
 * البلاغ المشابه يزيد العدّاد ويضيف ملاحظته (آخر 5 مختلفة). الحد لكل زائر في `reportProblemAction`.
 */
export function createReport(facilityId: string, kind: ReportKind, note: string | null, now = new Date()): ActionResult {
  const s = getStore();
  const f = s.facilities.find((x) => x.id === facilityId && x.status === "active");
  if (!f) return fail("facilityNotFound");
  const at = now.toISOString();
  const open = s.reports.find((r) => r.facilityId === facilityId && r.kind === kind && r.status === "open");
  if (open) {
    open.count += 1;
    open.lastReportedAt = at;
    if (note) open.notes = [note, ...open.notes.filter((n) => n !== note)].slice(0, REPORT_MAX_NOTES);
  } else {
    s.reports.push({ id: newId(), facilityId, kind, count: 1, notes: note ? [note] : [], status: "open", createdAt: at, lastReportedAt: at, resolvedAt: null });
  }
  return saved();
}

export function resolveReport(actor: Profile, reportId: string): ActionResult<{ facilityId: string }> {
  const r = getStore().reports.find((x) => x.id === reportId);
  if (!r) return fail("reportNotFound");
  if (!canManageFacility(actor, r.facilityId)) return NO_ACCESS;
  r.status = "resolved";
  r.resolvedAt = new Date().toISOString();
  const f = findFacility(r.facilityId);
  if (f) touch(f);
  return { ok: true, data: { facilityId: r.facilityId } };
}

/** "بياناتي صحيحة": يحدّث تاريخ آخر تحديث بدون أي تعديل */
export function confirmFacilityData(actor: Profile, facilityId: string): ActionResult {
  const f = findFacility(facilityId);
  if (!f || !canManageFacility(actor, facilityId)) return NO_ACCESS;
  touch(f);
  return ok;
}

/* ===== معرض الصور (حسب الباقة) ===== */

export function addPhoto(actor: Profile, facilityId: string, url: string): ActionResult {
  const f = findFacility(facilityId);
  if (!f || !canManageFacility(actor, facilityId)) return NO_ACCESS;
  const features = planFor(facilityId, new Date()).features;
  if (!features.gallery) return fail("galleryLocked");
  const s = getStore();
  const mine = s.photos.filter((p) => p.facilityId === facilityId);
  if (mine.length >= features.max_photos) return fail(msg("maxPhotosReached", features.max_photos));
  s.photos.push({ id: newId(), facilityId, url, sortOrder: mine.length });
  touch(f);
  return ok;
}

export function deletePhoto(actor: Profile, facilityId: string, photoId: string): ActionResult {
  const f = findFacility(facilityId);
  if (!f || !canManageFacility(actor, facilityId)) return NO_ACCESS;
  const s = getStore();
  s.photos = s.photos.filter((p) => !(p.id === photoId && p.facilityId === facilityId));
  touch(f);
  return ok;
}

/* ===== الإحصائيات ===== */

/** إدراج فقط، بدون أي بيانات عن الزائر */
export function recordEvent(facilityId: string, kind: EventKind): boolean {
  const s = getStore();
  const f = s.facilities.find((x) => x.id === facilityId && x.status === "active");
  if (!f) return false;
  s.events.push({ id: newId(), facilityId, kind, createdAt: new Date().toISOString() });
  persistStore();
  return true;
}

/* ===== مدير المنصة ===== */

export function setFacilityStatus(actor: Profile, facilityId: string, status: FacilityStatus): ActionResult {
  if (!actor.isSuperAdmin) return ADMIN_ONLY;
  const f = findFacility(facilityId);
  if (!f) return fail("facilityNotFound");
  // لا تفعيل قبل قبول الترخيص (للمنشآت الجديدة والموقوفة)
  if (status === "active" && f.status !== "active" && !validLicense(f.id, new Date())) return fail("licenseRequired");
  f.status = status;
  touch(f);
  return ok;
}

export function setFacilityFlags(
  actor: Profile,
  facilityId: string,
  flags: { isFeatured?: boolean },
): ActionResult {
  if (!actor.isSuperAdmin) return ADMIN_ONLY;
  const f = findFacility(facilityId);
  if (!f) return fail("facilityNotFound");
  // شارة «مرخّصة» لا تُمنح يدوياً: تأتي من مراجعة الترخيص فقط
  if (flags.isFeatured !== undefined) f.isFeatured = flags.isFeatured;
  touch(f);
  return ok;
}

export function createSubscription(
  actor: Profile,
  input: { facilityId: string; planId: string; months: number; paymentRef: string | null; notes: string | null },
): ActionResult {
  if (!actor.isSuperAdmin) return ADMIN_ONLY;
  const s = getStore();
  if (!findFacility(input.facilityId)) return fail("facilityNotFound");
  const plan = s.plans.find((p) => p.id === input.planId);
  if (!plan || plan.key === "free") return fail("choosePaidPlan");

  const now = new Date();
  // التجديد يبدأ من نهاية الاشتراك الحالي إذا لسه ساري، باش ما يضيعش على المنشأة شيء
  const current = s.subscriptions
    .filter((x) => x.facilityId === input.facilityId && x.status === "active" && new Date(x.endsAt) > now)
    .sort((a, b) => b.endsAt.localeCompare(a.endsAt))[0];
  const start = current && current.planId === plan.id ? new Date(current.endsAt) : now;
  if (current && current.planId !== plan.id) current.status = "cancelled";

  const end = new Date(start);
  end.setMonth(end.getMonth() + input.months);

  s.subscriptions.push({
    id: newId(),
    facilityId: input.facilityId,
    planId: plan.id,
    startsAt: start.toISOString(),
    endsAt: end.toISOString(),
    status: "active",
    paymentMethod: "manual",
    paymentRef: input.paymentRef,
    notes: input.notes,
    createdAt: now.toISOString(),
  });
  return saved();
}

export function cancelSubscription(actor: Profile, subscriptionId: string): ActionResult {
  if (!actor.isSuperAdmin) return ADMIN_ONLY;
  const sub = getStore().subscriptions.find((x) => x.id === subscriptionId);
  if (!sub) return fail("subscriptionNotFound");
  sub.status = "cancelled";
  return saved();
}

export function updatePlan(
  actor: Profile,
  planId: string,
  data: { name: string; nameEn: string; priceLyd: number; features: PlanFeatures },
): ActionResult {
  if (!actor.isSuperAdmin) return ADMIN_ONLY;
  const plan = getStore().plans.find((p) => p.id === planId);
  if (!plan) return fail("planNotFound");
  if (plan.key === "free" && data.priceLyd !== 0) return fail("freePlanZero");
  Object.assign(plan, { name: data.name, nameEn: data.nameEn, priceLyd: data.priceLyd, features: { ...data.features } });
  return saved();
}

type CatalogKind = "services" | "specialties";

export function saveCatalogItem(
  actor: Profile,
  kind: CatalogKind,
  id: string | null,
  data: { name: string; nameEn: string; slug: string },
): ActionResult {
  if (!actor.isSuperAdmin) return ADMIN_ONLY;
  const list = getStore()[kind];
  if (list.some((x) => x.slug === data.slug && x.id !== id)) {
    return { ok: false, error: "slugTaken", fieldErrors: { slug: "slugTakenShort" } };
  }
  if (id) {
    const item = list.find((x) => x.id === id);
    if (!item) return fail("itemNotFound");
    Object.assign(item, data);
  } else {
    list.push({ id: newId(), ...data });
  }
  return saved();
}

export function deleteCatalogItem(actor: Profile, kind: CatalogKind, id: string): ActionResult {
  if (!actor.isSuperAdmin) return ADMIN_ONLY;
  const s = getStore();
  const inUse =
    kind === "services" ? s.facilityServices.some((x) => x.serviceId === id) : s.doctors.some((d) => d.specialtyId === id);
  if (inUse) return fail("inUse");
  if (kind === "services") s.services = s.services.filter((x) => x.id !== id);
  else s.specialties = s.specialties.filter((x) => x.id !== id);
  return saved();
}

export function saveCity(
  actor: Profile,
  id: string | null,
  data: { name: string; nameEn: string; slug: string; lat: number; lng: number },
): ActionResult {
  if (!actor.isSuperAdmin) return ADMIN_ONLY;
  const s = getStore();
  if (s.cities.some((x) => x.slug === data.slug && x.id !== id)) {
    return { ok: false, error: "slugTaken", fieldErrors: { slug: "slugTakenShort" } };
  }
  if (id) {
    const city = s.cities.find((x) => x.id === id);
    if (!city) return fail("cityNotFound");
    Object.assign(city, data);
  } else {
    s.cities.push({ id: newId(), ...data });
  }
  return saved();
}

export function deleteCity(actor: Profile, id: string): ActionResult {
  if (!actor.isSuperAdmin) return ADMIN_ONLY;
  const s = getStore();
  if (s.facilities.some((f) => f.cityId === id)) return fail("cityHasFacilities");
  s.cities = s.cities.filter((x) => x.id !== id);
  return saved();
}

/* ===== الترخيص ===== */

/** is_verified في قاعدة البيانات = للمنشأة ترخيص مقبول وساري */
function syncVerified(facilityId: string) {
  const f = findFacility(facilityId);
  if (f) f.isVerified = Boolean(validLicense(facilityId, new Date()));
}

/** صاحب المنشأة يرفع ترخيصاً جديداً أو مجدَّداً. إذا كان آخر طلب قيد المراجعة يُستبدل بدل التكديس */
export function submitLicense(
  actor: Profile,
  facilityId: string,
  data: { number: string; authority: string; expiresOn: string; file: string },
): ActionResult {
  if (!findFacility(facilityId) || !canManageFacility(actor, facilityId)) return NO_ACCESS;
  const s = getStore();
  const latest = latestLicense(facilityId);
  const now = new Date().toISOString();
  if (latest && latest.status === "pending") {
    Object.assign(latest, data, { submittedAt: now });
  } else {
    s.licenses.push({ id: newId(), facilityId, ...data, status: "pending", rejectionReason: null, submittedAt: now, reviewedAt: null });
  }
  return saved();
}

/** مراجعة مدير المنصة: قبول (يمنح الشارة) أو رفض مع سبب يظهر للمنشأة */
export function reviewLicense(
  actor: Profile,
  licenseId: string,
  review: { decision: "approved" | "rejected"; reason: string | null },
): ActionResult<{ facilityId: string }> {
  if (!actor.isSuperAdmin) return ADMIN_ONLY;
  const license = getStore().licenses.find((l) => l.id === licenseId);
  if (!license) return fail("licenseNotFound");
  license.status = review.decision;
  license.rejectionReason = review.decision === "rejected" ? review.reason : null;
  license.reviewedAt = new Date().toISOString();
  syncVerified(license.facilityId);
  persistStore();
  return { ok: true, data: { facilityId: license.facilityId } };
}

/**
 * ملف الترخيص أو إيصال التحويل: لصاحب المنشأة ومدير المنصة فقط، ولا يظهر للزوار أبداً
 * (مقابل سياسة RLS على حاوية التخزين الخاصة).
 */
export function getDocument(actor: Profile, kind: "license" | "receipt", id: string): ActionResult<{ file: string }> {
  const s = getStore();
  if (kind === "license") {
    const l = s.licenses.find((x) => x.id === id);
    if (!l || !canManageFacility(actor, l.facilityId)) return NO_ACCESS;
    return { ok: true, data: { file: l.file } };
  }
  const r = s.subscriptionRequests.find((x) => x.id === id);
  if (!r || !canManageFacility(actor, r.facilityId)) return NO_ACCESS;
  return { ok: true, data: { file: r.receipt } };
}

/* ===== طلبات الاشتراك ===== */

/** المنشأة تطلب باقة مع إيصال التحويل. طلب واحد قيد المراجعة في كل مرة */
export function submitSubscriptionRequest(
  actor: Profile,
  facilityId: string,
  data: { planId: string; months: number; receipt: string; paymentRef: string | null; note: string | null },
): ActionResult {
  if (!findFacility(facilityId) || !canManageFacility(actor, facilityId)) return NO_ACCESS;
  const s = getStore();
  if (!paymentConfigured()) return fail("paymentNotConfigured");
  const plan = s.plans.find((p) => p.id === data.planId);
  if (!plan || plan.key === "free") return fail("choosePaidPlan");
  if (s.subscriptionRequests.some((r) => r.facilityId === facilityId && r.status === "pending")) return fail("requestPending");
  s.subscriptionRequests.push({
    id: newId(),
    facilityId,
    planId: plan.id,
    months: data.months,
    amountLyd: plan.priceLyd * data.months,
    receipt: data.receipt,
    paymentRef: data.paymentRef,
    note: data.note,
    status: "pending",
    rejectionReason: null,
    createdAt: new Date().toISOString(),
    reviewedAt: null,
  });
  return saved();
}

/** المنشأة تسحب طلبها قبل مراجعته */
export function cancelSubscriptionRequest(actor: Profile, requestId: string): ActionResult {
  const s = getStore();
  const r = s.subscriptionRequests.find((x) => x.id === requestId);
  if (!r || !canManageFacility(actor, r.facilityId)) return NO_ACCESS;
  if (r.status !== "pending") return fail("requestReviewed");
  s.subscriptionRequests = s.subscriptionRequests.filter((x) => x.id !== requestId);
  return saved();
}

/** موافقة مدير المنصة تفعّل الاشتراك مباشرة حسب الباقة والمدة المطلوبة */
export function reviewSubscriptionRequest(
  actor: Profile,
  requestId: string,
  review: { decision: "approved" | "rejected"; reason: string | null },
): ActionResult<{ facilityId: string }> {
  if (!actor.isSuperAdmin) return ADMIN_ONLY;
  const r = getStore().subscriptionRequests.find((x) => x.id === requestId);
  if (!r) return fail("requestNotFound");
  if (r.status !== "pending") return fail("requestReviewed");
  if (review.decision === "approved") {
    const created = createSubscription(actor, {
      facilityId: r.facilityId,
      planId: r.planId,
      months: r.months,
      paymentRef: r.paymentRef,
      notes: r.note,
    });
    if (!created.ok) return created;
  }
  r.status = review.decision;
  r.rejectionReason = review.decision === "rejected" ? review.reason : null;
  r.reviewedAt = new Date().toISOString();
  persistStore();
  return { ok: true, data: { facilityId: r.facilityId } };
}

/* ===== بيانات الدفع ===== */

export function updatePaymentSettings(
  actor: Profile,
  data: { bankName: string; accountHolder: string; accountNumber: string; iban: string | null; instructions: string | null },
): ActionResult {
  if (!actor.isSuperAdmin) return ADMIN_ONLY;
  getStore().paymentSettings = { ...data, updatedAt: new Date().toISOString() };
  return saved();
}

/* ===== الحساب ===== */

export function updateAccount(actor: Profile, data: { fullName: string; phone: string | null }): ActionResult {
  const p = getStore().profiles.find((x) => x.userId === actor.userId);
  if (!p) return NO_ACCESS;
  p.fullName = data.fullName;
  p.phone = data.phone;
  return saved();
}

/** تغيير كلمة المرور يُخرج كل الأجهزة الأخرى (يبقى المتصفح الحالي فقط) */
/** keepToken: جلسة تبقى (الوضع المحلي؛ الافتراضي جلسة المتصفح الحالي) */
export async function changePassword(actor: Profile, data: { current: string; next: string }, keepToken?: string | null): Promise<ActionResult> {
  if (!(await verifyAccountPassword(actor, data.current))) {
    return { ok: false, error: "wrongCurrentPassword", fieldErrors: { current: "wrongCurrentPassword" } };
  }
  return (await changeOwnPassword(actor, data.next, keepToken)) ? { ok: true } : { ok: false, error: "network" };
}

const TEMP_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

/**
 * مدير المنصة يصدر كلمة مرور مؤقتة لمسؤول منشأة نسيها (لا يوجد بريد لإرسال رابط استعادة بعد).
 * تُعرض مرة واحدة، ويخرج المسؤول من كل أجهزته.
 */
export async function resetOwnerPassword(actor: Profile, facilityId: string): Promise<ActionResult<{ email: string; password: string }>> {
  if (!actor.isSuperAdmin) return ADMIN_ONLY;
  const s = getStore();
  if (!findFacility(facilityId)) return fail("facilityNotFound");
  const member =
    s.members.find((m) => m.facilityId === facilityId && m.role === "owner") ?? s.members.find((m) => m.facilityId === facilityId);
  const owner = member ? s.profiles.find((p) => p.userId === member.userId) : undefined;
  if (!owner) return fail("ownerNotFound");
  const password = Array.from({ length: 10 }, () => TEMP_ALPHABET[randomInt(TEMP_ALPHABET.length)]).join("") + "@" + randomInt(10, 99);
  if (!(await setAccountPassword(owner.userId, password))) return fail("network");
  return { ok: true, data: { email: owner.email, password } };
}
