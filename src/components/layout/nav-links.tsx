"use client";

import { usePathname } from "next/navigation";
import { Link } from "@/i18n/link";
import { useI18n } from "@/i18n/client";
import { splitLocale } from "@/i18n/config";
import { NAV_LINKS } from "@/lib/strings";
import { cn } from "@/lib/utils";

/** روابط الأقسام الرئيسية في رأس الصفحات العامة (الشاشات الكبيرة) */
export function NavLinks({ className }: { className?: string }) {
  const { t } = useI18n();
  const path = splitLocale(usePathname() || "/").path;
  return (
    <nav aria-label={t.nav.mainSections} className={className}>
      <ul className="flex items-center gap-0.5">
        {NAV_LINKS.filter((l) => l.key !== "emergency").map((l) => {
          const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 items-center rounded-lg px-3 text-sm font-medium transition-colors",
                  active ? "bg-primary-soft text-primary" : "text-ink-muted hover:bg-muted hover:text-ink",
                )}
              >
                {t.nav[l.key]}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
