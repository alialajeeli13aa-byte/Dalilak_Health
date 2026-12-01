import { lang } from "next/root-params";
import { DEFAULT_LOCALE, getDictionary, isLocale, localizePath, type Locale } from "./index";

/** لغة الصفحة الحالية من أول مقطع في الرابط ([lang]) — في مكونات الخادم فقط */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  return value && isLocale(value) ? value : DEFAULT_LOCALE;
}

export async function getI18n() {
  const locale = await getLocale();
  return {
    locale,
    t: getDictionary(locale),
    href: (path: string) => localizePath(locale, path),
  };
}
