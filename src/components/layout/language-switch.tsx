"use client";

import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { Languages } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { localizePath, splitLocale, type Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

/** رابط المسار الحالي باللغة الأخرى */
export function useOtherLocaleHref(): { other: Locale; href: string } {
  const { locale } = useI18n();
  const pathname = usePathname() || "/";
  const other: Locale = locale === "ar" ? "en" : "ar";
  return { other, href: localizePath(other, splitLocale(pathname).path) };
}

/** زر ظاهر للتبديل بين العربية والإنجليزية (يبقى المستخدم في الصفحة نفسها) */
export function LanguageSwitch({ className, iconOnly = false }: { className?: string; iconOnly?: boolean }) {
  const { t } = useI18n();
  const { other, href } = useOtherLocaleHref();
  return (
    <NextLink
      href={href}
      hrefLang={other}
      aria-label={t.settings.switchLanguageLabel}
      title={t.settings.switchLanguageLabel}
      onClick={(e) => {
        // نحافظ على معاملات الرابط (?q=...) عند التبديل
        if (window.location.search) {
          e.preventDefault();
          window.location.assign(href + window.location.search);
        }
      }}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-ink-muted transition-colors hover:bg-muted hover:text-ink",
        className,
      )}
    >
      <Languages aria-hidden className="size-[18px]" />
      {!iconOnly && <span lang={other}>{t.settings.switchLanguage}</span>}
    </NextLink>
  );
}
