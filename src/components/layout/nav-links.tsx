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
                  "inline-flex h-10 items-center rounded-lg px-3 text-sm transition-colors",
                  // الصفحة الحالية = «أنت هنا»: أصفر مع خط تحته (لا يعتمد على اللون وحده)
                  active
                    ? "font-bold text-signal underline decoration-2 underline-offset-8"
                    : "font-medium text-board-ink/80 hover:bg-board-ink/10 hover:text-board-ink",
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
