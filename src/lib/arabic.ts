/** تشكيل وتطويل: تُحذف قبل المقارنة */
const DIACRITICS = /[ً-ٰٟـ]/g;
const ARABIC_INDIC_DIGITS = /[٠-٩]/g;
const PERSIAN_DIGITS = /[۰-۹]/g;

/** يحوّل الأرقام العربية الهندية (٠١٢) والفارسية إلى أرقام غربية (012) */
export function toWesternDigits(text: string): string {
  return text
    .replace(ARABIC_INDIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(PERSIAN_DIGITS, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/**
 * توحيد الكتابة للبحث: أ/إ/آ/ٱ → ا، ة → ه، ى → ي، وحذف التشكيل.
 * لازم تطابق دالة التوحيد في قاعدة البيانات.
 */
export function normalizeArabic(text: string): string {
  return toWesternDigits(text)
    .replace(DIACRITICS, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** يرجع رقم الهاتف المحلي بصيغة 0912345678، أو null إذا الرقم مش ليبي صالح */
export function normalizePhone(phone: string): string | null {
  let digits = toWesternDigits(phone).replace(/\D/g, "");
  if (digits.startsWith("00218")) digits = digits.slice(5);
  else if (digits.startsWith("218")) digits = digits.slice(3);
  if (!digits.startsWith("0")) digits = `0${digits}`;
  return digits.length === 10 || digits.length === 9 ? digits : null;
}

/**
 * تنسيق رقم الهاتف للعرض: 091 234 5678 (موبايل) أو 021 123 4567 (أرضي).
 * يُعرض دائماً داخل <span dir="ltr">.
 */
export function formatPhone(phone: string): string {
  const local = normalizePhone(phone);
  if (!local) return phone.trim();
  return `${local.slice(0, 3)} ${local.slice(3, local.length - 4)} ${local.slice(-4)}`;
}

/** رابط tel: بصيغة دولية */
export function telHref(phone: string): string {
  const local = normalizePhone(phone);
  return local ? `tel:+218${local.slice(1)}` : `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/** لغة العرض للتنسيق (مكررة هنا لتجنّب الاعتماد الدائري مع i18n) */
type Lang = "ar" | "en";

function intlLocale(lang: Lang): string {
  return lang === "ar" ? "ar-LY" : "en-GB";
}

/** "08:00" → "8:00 ص" بالعربية أو "8:00 AM" بالإنجليزية */
export function formatTime(time: string, lang: Lang = "ar"): string {
  const [h = "0", m = "0"] = time.split(":");
  const hours = Number(h) % 24;
  const am = hours < 12;
  const hours12 = hours % 12 === 0 ? 12 : hours % 12;
  const period = lang === "ar" ? (am ? "ص" : "م") : am ? "AM" : "PM";
  return `${hours12}:${m.padStart(2, "0")} ${period}`;
}

/** "8:00 ص – 4:00 م" */
export function formatTimeRange(start: string, end: string, lang: Lang = "ar"): string {
  return `${formatTime(start, lang)} – ${formatTime(end, lang)}`;
}

export function formatDate(
  date: Date | string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" },
  lang: Lang = "ar",
): string {
  const value = typeof date === "string" ? new Date(date.length === 10 ? `${date}T12:00:00Z` : date) : date;
  return new Intl.DateTimeFormat(intlLocale(lang), {
    ...options,
    numberingSystem: "latn",
    timeZone: "Africa/Tripoli",
  }).format(value);
}

/** 850 → "850 م"، 1234 → "1.2 كم" (أو m / km) */
export function formatDistance(meters: number, lang: Lang = "ar"): string {
  const [m, km] = lang === "ar" ? ["م", "كم"] : ["m", "km"];
  if (meters < 1000) return `${Math.round(meters / 10) * 10} ${m}`;
  const value = meters / 1000;
  return `${value < 10 ? value.toFixed(1).replace(/\.0$/, "") : Math.round(value)} ${km}`;
}

const TRANSLIT: Record<string, string> = {
  ا: "a", أ: "a", إ: "e", آ: "a", ٱ: "a", ب: "b", ت: "t", ث: "th", ج: "j", ح: "h", خ: "kh",
  د: "d", ذ: "th", ر: "r", ز: "z", س: "s", ش: "sh", ص: "s", ض: "d", ط: "t", ظ: "z", ع: "a",
  غ: "gh", ف: "f", ق: "q", ك: "k", ل: "l", م: "m", ن: "n", ه: "h", ة: "a", و: "w", ؤ: "w",
  ي: "y", ى: "a", ئ: "y", ء: "",
};

/** رابط لاتيني مقروء من اسم عربي: "مختبر الشفاء" → "mkhtbr-alshfaa" */
export function slugify(text: string): string {
  const latin = Array.from(toWesternDigits(text).replace(DIACRITICS, ""))
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join("")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return latin.slice(0, 60).replace(/-+$/, "") || "facility";
}

/** عدد الأيام بين تاريخ ماضٍ والآن (لعرض "آخر تحديث") */
export function daysSince(iso: string, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000));
}

/** فترة بين تاريخين "YYYY-MM-DD": "14 – 18 نوفمبر" أو "28 أكتوبر – 3 نوفمبر" */
export function formatDateRange(startsOn: string, endsOn: string, lang: Lang = "ar"): string {
  const start = new Date(`${startsOn}T12:00:00Z`);
  const end = new Date(`${endsOn}T12:00:00Z`);
  const opts = { timeZone: "UTC", numberingSystem: "latn" } as const;
  const dayMonth = new Intl.DateTimeFormat(intlLocale(lang), { ...opts, day: "numeric", month: "long" });
  if (startsOn === endsOn) return dayMonth.format(start);
  const sameMonth = startsOn.slice(0, 7) === endsOn.slice(0, 7);
  const startText = sameMonth
    ? new Intl.DateTimeFormat(intlLocale(lang), { ...opts, day: "numeric" }).format(start)
    : dayMonth.format(start);
  return `${startText} – ${dayMonth.format(end)}`;
}
