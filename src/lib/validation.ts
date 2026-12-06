import { z } from "zod";
import { normalizePhone } from "@/lib/arabic";
import { tripoliDate } from "@/lib/hours";
import { ACTIVE_FACILITY_TYPES, REPORT_KINDS } from "@/lib/strings";

// مخططات التحقق المشتركة بين النماذج (المتصفح) والـ Server Actions (السيرفر).
// الرسائل مفاتيح في القاموس (messages.*) وتُترجم عند العرض؛ "tooLong|120" = مفتاح مع قيمة.

const ACTIVE_TYPES = ACTIVE_FACILITY_TYPES as [(typeof ACTIVE_FACILITY_TYPES)[number], ...(typeof ACTIVE_FACILITY_TYPES)[number][]];

const required = () => z.string().trim().min(1, "required");
const maxLen = (n: number) => `tooLong|${n}`;

export const phoneField = z
  .string()
  .trim()
  .refine((v) => normalizePhone(v) !== null, "phone")
  .transform((v) => normalizePhone(v) ?? v);

const optionalPhone = z
  .string()
  .trim()
  .refine((v) => v === "" || normalizePhone(v) !== null, "phone")
  .transform((v) => (v === "" ? null : normalizePhone(v)));

const emailField = z.string().trim().toLowerCase().pipe(z.email("email"));

const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .refine((v) => v === "" || z.email().safeParse(v).success, "email")
  .transform((v) => (v === "" ? null : v));

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, maxLen(max))
    .transform((v) => (v === "" ? null : v));

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "time");
const day = z.number().int().min(0).max(6);
const lat = z.number("chooseLocation").min(19, "outsideLibya").max(34, "outsideLibya");
const lng = z.number("chooseLocation").min(9, "outsideLibya").max(26, "outsideLibya");

export const facilityTypeField = z.enum(ACTIVE_TYPES, "chooseType");

const dateField = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date");

/* ===== المستندات (الترخيص وإيصال التحويل) ===== */

/** صورة مضغوطة (WebP) حتى 800KB، أو PDF حتى 2MB */
export const MAX_DOC_IMAGE_BYTES = 800 * 1024;
export const MAX_DOC_PDF_BYTES = 2 * 1024 * 1024;
const DOC_PATTERN = /^data:(image\/(webp|jpeg|png)|application\/pdf);base64,/;
const base64Bytes = (v: string) => Math.floor(((v.length - v.indexOf(",") - 1) * 3) / 4);

// superRefine لرسالة واحدة فقط لكل حالة (المطلوب ← الصيغة ← الحجم)
export const documentFile = z.string().superRefine((v, ctx) => {
  if (!v) return void ctx.addIssue({ code: "custom", message: "documentRequired" });
  if (!DOC_PATTERN.test(v)) return void ctx.addIssue({ code: "custom", message: "documentFormat" });
  const max = v.startsWith("data:application/pdf") ? MAX_DOC_PDF_BYTES : MAX_DOC_IMAGE_BYTES;
  if (base64Bytes(v) > max * 1.05) ctx.addIssue({ code: "custom", message: "documentTooLarge" });
});

/** تاريخ انتهاء لم يمضِ بعد (بتوقيت طرابلس) */
const futureDate = z.string().superRefine((v, ctx) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return void ctx.addIssue({ code: "custom", message: v ? "date" : "required" });
  if (v < tripoliDate(new Date())) ctx.addIssue({ code: "custom", message: "licenseExpired" });
});

const licenseNumber = required().max(60, maxLen(60));
const licenseAuthority = required().max(120, maxLen(120));

export const licenseSchema = z.object({
  number: licenseNumber,
  authority: licenseAuthority,
  expiresOn: futureDate,
  file: documentFile,
});

/** مراجعة مدير المنصة: السبب إجباري عند الرفض */
export const reviewSchema = z
  .object({ decision: z.enum(["approved", "rejected"]), reason: optionalText(300) })
  .superRefine((v, ctx) => {
    if (v.decision === "rejected" && !v.reason) ctx.addIssue({ code: "custom", path: ["reason"], message: "reasonRequired" });
  });

/* ===== المصادقة ===== */

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "passwordRequired"),
});

/* ===== الحساب ===== */

export const accountSchema = z.object({
  fullName: required().max(100, maxLen(100)),
  phone: optionalPhone,
});

export const passwordChangeSchema = z
  .object({
    current: z.string().min(1, "passwordRequired"),
    next: z.string().min(8, "password8").max(128, maxLen(128)),
    confirm: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.next && v.confirm !== v.next) ctx.addIssue({ code: "custom", path: ["confirm"], message: "passwordMismatch" });
    if (v.current && v.next === v.current) ctx.addIssue({ code: "custom", path: ["next"], message: "samePassword" });
  });

/* ===== «نسيت كلمة المرور» (واجهة فقط حالياً، دون إرسال) ===== */

export const forgotEmailSchema = z.object({ email: emailField });

export const otpSchema = z.object({ code: z.string().regex(/^\d{6}$/, "codeIncomplete") });

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "password8").max(128, maxLen(128)),
    confirm: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.password && v.confirm !== v.password) ctx.addIssue({ code: "custom", path: ["confirm"], message: "passwordMismatch" });
  });

export const registerSchema = z.object({
  fullName: required().max(100, maxLen(100)),
  email: emailField,
  password: z.string().min(8, "password8"),
  phone: phoneField,
  facilityName: required().max(120, maxLen(120)),
  facilityType: facilityTypeField,
  cityId: required(),
  address: required().max(200, maxLen(200)),
  lat,
  lng,
  // الترخيص إجباري عند التسجيل
  licenseNumber,
  licenseAuthority,
  licenseExpiresOn: futureDate,
  licenseFile: documentFile,
});

/* ===== لوحة المنشأة ===== */

export const profileSchema = z.object({
  name: required().max(120, maxLen(120)),
  nameEn: optionalText(120),
  type: facilityTypeField,
  cityId: required(),
  address: required().max(200, maxLen(200)),
  lat,
  lng,
  phones: z.array(z.object({ value: phoneField })).min(1, "minOnePhone").max(5, "maxPhones"),
  whatsapp: optionalPhone,
  email: optionalEmail,
  description: optionalText(1000),
});

export const hoursSchema = z
  .object({
    is24_7: z.boolean(),
    days: z
      .array(
        z.object({
          day,
          closed: z.boolean(),
          periods: z.array(z.object({ opensAt: time, closesAt: time })).max(4, "maxPeriods"),
        }),
      )
      .length(7),
  })
  .superRefine((value, ctx) => {
    if (value.is24_7) return;
    value.days.forEach((d, i) => {
      if (!d.closed && d.periods.length === 0) {
        ctx.addIssue({ code: "custom", path: ["days", i, "periods"], message: "addPeriodOrClosed" });
      }
      d.periods.forEach((p, j) => {
        if (p.opensAt === p.closesAt) {
          ctx.addIssue({ code: "custom", path: ["days", i, "periods", j, "closesAt"], message: "sameTime" });
        }
      });
    });
  });

export const servicesSchema = z.object({
  serviceIds: z.array(z.string()).max(60),
});

export const doctorSchema = z.object({
  fullName: required().max(100, maxLen(100)),
  fullNameEn: optionalText(100),
  specialtyId: required(),
  title: optionalText(60),
  bio: optionalText(600),
  isActive: z.boolean(),
  schedules: z
    .array(z.object({ day, startsAt: time, endsAt: time, note: optionalText(80) }))
    .max(21, "tooManySlots"),
});

/** صورة مضغوطة كـ data URL (WebP، حد أقصى ~300KB) */
export const MAX_IMAGE_BYTES = 300 * 1024;
export const imageDataUrl = z
  .string()
  .regex(/^data:image\/(webp|jpeg|png);base64,/, "imageFormat")
  .refine((v) => Math.floor(((v.length - v.indexOf(",") - 1) * 3) / 4) <= MAX_IMAGE_BYTES * 1.05, "imageTooLarge");

/* ===== البلاغات والزيارات والمناوبات ===== */

export const reportSchema = z.object({
  facilityId: z.string().min(1).max(64),
  kind: z.enum(REPORT_KINDS as [string, ...string[]], "chooseKind").transform((v) => v as (typeof REPORT_KINDS)[number]),
  note: optionalText(300),
});


export const visitSchema = z
  .object({
    doctorMode: z.enum(["existing", "new"]),
    existingDoctorId: z.string(),
    fullName: z.string().trim().max(100, maxLen(100)),
    fullNameEn: optionalText(100),
    specialtyId: z.string(),
    title: optionalText(60),
    startsOn: dateField,
    endsOn: dateField,
    visitingFrom: optionalText(60),
    note: optionalText(300),
  })
  .superRefine((v, ctx) => {
    if (v.doctorMode === "existing" && !v.existingDoctorId) {
      ctx.addIssue({ code: "custom", path: ["existingDoctorId"], message: "chooseDoctor" });
    }
    if (v.doctorMode === "new") {
      if (!v.fullName) ctx.addIssue({ code: "custom", path: ["fullName"], message: "required" });
      if (!v.specialtyId) ctx.addIssue({ code: "custom", path: ["specialtyId"], message: "chooseFromList" });
    }
    if (v.endsOn < v.startsOn) ctx.addIssue({ code: "custom", path: ["endsOn"], message: "endBeforeStart" });
  });

export const dutiesSchema = z.object({
  dates: z.array(dateField).min(1, "minOneDay").max(62, "maxDays"),
  startTime: time,
  endTime: time,
});

/* ===== لوحة الإدارة ===== */

export const subscriptionSchema = z.object({
  facilityId: required(),
  planId: required(),
  months: z.number().int().min(1, "monthsMin").max(24, "monthsMax"),
  paymentRef: optionalText(80),
  notes: optionalText(300),
});

export const planSchema = z.object({
  name: required().max(40, maxLen(40)),
  nameEn: required().max(40, maxLen(40)),
  priceLyd: z.number().min(0, "negativePrice").max(100_000),
  features: z.object({
    doctors: z.boolean(),
    max_doctors: z.number().int().min(0).max(1000),
    gallery: z.boolean(),
    max_photos: z.number().int().min(0).max(200),
    featured: z.boolean(),
    analytics: z.boolean(),
  }),
});

const slugField = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "slugFormat");

export const catalogItemSchema = z.object({
  name: required().max(60, maxLen(60)),
  nameEn: required().max(60, maxLen(60)),
  slug: slugField,
});

export const citySchema = catalogItemSchema.extend({ lat, lng });

/* ===== طلبات الاشتراك وبيانات الدفع ===== */

export const subscriptionRequestSchema = z.object({
  planId: required(),
  months: z.number().int().min(1, "monthsMin").max(24, "monthsMax"),
  receipt: documentFile,
  paymentRef: optionalText(80),
  note: optionalText(300),
});

export const paymentSettingsSchema = z.object({
  bankName: required().max(80, maxLen(80)),
  accountHolder: required().max(120, maxLen(120)),
  accountNumber: required().max(40, maxLen(40)),
  iban: optionalText(40),
  instructions: optionalText(600),
});

export type LoginInput = z.input<typeof loginSchema>;
export type RegisterInput = z.input<typeof registerSchema>;
export type ProfileInput = z.input<typeof profileSchema>;
export type HoursInput = z.input<typeof hoursSchema>;
export type DoctorInput = z.input<typeof doctorSchema>;
export type SubscriptionInput = z.input<typeof subscriptionSchema>;
export type PlanInput = z.input<typeof planSchema>;
export type CatalogItemInput = z.input<typeof catalogItemSchema>;
export type CityInput = z.input<typeof citySchema>;
export type ReportInput = z.input<typeof reportSchema>;
export type VisitInput = z.input<typeof visitSchema>;
export type DutiesInput = z.input<typeof dutiesSchema>;
export type LicenseInput = z.input<typeof licenseSchema>;
export type AccountInput = z.input<typeof accountSchema>;
export type PasswordChangeInput = z.input<typeof passwordChangeSchema>;
export type ForgotEmailInput = z.input<typeof forgotEmailSchema>;
export type OtpInput = z.input<typeof otpSchema>;
export type ResetPasswordInput = z.input<typeof resetPasswordSchema>;
export type ReviewInput = z.input<typeof reviewSchema>;
export type SubscriptionRequestInput = z.input<typeof subscriptionRequestSchema>;
export type PaymentSettingsInput = z.input<typeof paymentSettingsSchema>;
