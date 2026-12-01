import ar, { type Dictionary, type MessageKey } from "./dictionaries/ar";
import en from "./dictionaries/en";
import { fmt, type Locale } from "./config";

export type { Dictionary, MessageKey };
export * from "./config";

const DICTIONARIES: Record<Locale, Dictionary> = { ar, en };

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}

export type PluralForms = { zero: string; one: string; two: string; few: string; many: string };

/** صيغة الجمع: العربية (مفرد، مثنى، جمع قلة 3–10، جمع كثرة) والإنجليزية (مفرد/جمع) */
export function plural(locale: Locale, n: number, forms: PluralForms): string {
  let form: keyof PluralForms;
  if (n === 0) form = "zero";
  else if (n === 1) form = "one";
  else if (n === 2) form = "two";
  else if (locale === "ar" && n % 100 >= 3 && n % 100 <= 10) form = "few";
  else form = "many";
  return fmt(forms[form], { n });
}

/**
 * رسائل التحقق وأخطاء الخادم تُرسل كمفاتيح ("required" أو "tooLong|1000")
 * وتُترجم عند العرض. أي نص غير معروف يظهر كما هو.
 */
export function translateMessage(t: Dictionary, message: string | undefined | null): string {
  if (!message) return "";
  const [key, param] = message.split("|");
  const template = (t.messages as Record<string, string>)[key ?? ""];
  return template ? fmt(template, { n: param ?? "" }) : message;
}

/** رسالة بمعامل: msg("tooLong", 1000) → "tooLong|1000" */
export function msg(key: MessageKey, param?: string | number): string {
  return param === undefined ? key : `${key}|${param}`;
}

/** الاسم حسب اللغة: الإنجليزي إن وُجد، وإلا العربي */
export function pickName(locale: Locale, name: string, nameEn?: string | null): string {
  return locale === "en" && nameEn ? nameEn : name;
}

/** "قبل 3 أيام" / "3 days ago" — للعرض في المتصفح */
export function timeAgo(t: Dictionary, locale: Locale, iso: string, now: Date): string {
  const days = Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000));
  if (days < 30) return plural(locale, days, t.time.daysAgo);
  const months = Math.floor(days / 30);
  if (months < 12) return plural(locale, months, t.time.monthsAgo);
  return t.time.overYear;
}

/** لغة من قيمة params (لـ generateMetadata) */
export function localeFrom(value: string): Locale {
  return value === "en" ? "en" : "ar";
}

/** روابط اللغتين لنفس الصفحة (alternates في metadata) */
export function alternatesFor(locale: Locale, path: string) {
  return {
    canonical: locale === "ar" ? path : `/en${path === "/" ? "" : path}`,
    languages: { ar: path, en: `/en${path === "/" ? "" : path}` },
  };
}
