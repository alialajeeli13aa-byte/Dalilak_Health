"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { getDictionary, localizePath, type Dictionary, type Locale } from "./index";

type I18nValue = { locale: Locale; t: Dictionary; href: (path: string) => string };

const I18nContext = createContext<I18nValue | null>(null);

/** القواميس صغيرة ومستوردة في الحزمة، فيكفي تمرير اللغة فقط */
export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo<I18nValue>(
    () => ({ locale, t: getDictionary(locale), href: (path) => localizePath(locale, path) }),
    [locale],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n خارج I18nProvider");
  return ctx;
}
