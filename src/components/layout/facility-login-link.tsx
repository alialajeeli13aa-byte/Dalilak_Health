"use client";

import { LayoutDashboard, LogIn } from "lucide-react";
import { Link } from "@/i18n/link";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n";
import { useSessionUser } from "@/lib/session-client";
import { cn } from "@/lib/utils";

/**
 * مدخل واضح لمديري المنشآت ومدير المنصة.
 * الزائر: «دخول المنشآت». من سجّل دخوله: اسمه ورابط لوحته (/dashboard أو /admin).
 * compact: للهاتف — نص مختصر، وأيقونة فقط في الشاشات الضيقة جداً.
 */
export function FacilityLoginLink({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { t } = useI18n();
  const user = useSessionUser();
  const base = cn(
    "inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-primary/30 bg-primary-soft text-sm font-semibold text-primary transition-colors md:h-10 hover:border-primary hover:bg-primary hover:text-primary-foreground",
    compact ? "min-w-11 px-2 min-[380px]:px-2.5" : "px-3",
    className,
  );

  if (user) {
    // الاسم كاملاً (الاسم الأول وحده قد يكون «مدير» أو لقباً)، ويُختصر بنقاط إذا طال
    const name = user.name.trim() || t.nav.dashboard;
    const label = fmt(t.nav.signedInAs, { name: user.name });
    return (
      <Link href={user.admin ? "/admin" : "/dashboard"} prefetch={false} aria-label={label} title={label} className={cn(base, "animate-in fade-in-0 duration-200")}>
        <LayoutDashboard aria-hidden className="size-[18px] shrink-0" />
        <span className={cn("min-w-0 truncate", compact ? "hidden max-w-28 min-[380px]:inline" : "max-w-44")}>{name}</span>
      </Link>
    );
  }

  return (
    <Link
      href="/login"
      // دون تحميل مسبق: الزائر نادراً ما يحتاجها، وتنزيلها كان ينافس بلاطات الخريطة على الإنترنت البطيء
      prefetch={false}
      aria-label={compact ? t.nav.facilityLogin : undefined}
      title={t.nav.facilityLogin}
      className={base}
    >
      <LogIn aria-hidden className="size-[18px] shrink-0 rtl:-scale-x-100" />
      {compact ? <span className="hidden min-[380px]:inline">{t.nav.signInShort}</span> : t.nav.facilityLogin}
    </Link>
  );
}
