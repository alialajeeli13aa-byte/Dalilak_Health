"use client";

import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { timeAgo } from "@/i18n";
import { useNow } from "@/lib/use-now";

/** بعد هذه المدة نعدّ البيانات قديمة وننبّه الزائر */
const STALE_DAYS = 90;

/** «آخر تحديث للبيانات: قبل 3 أيام» — يُحسب في المتصفح ليبقى صحيحاً حتى لو كانت الصفحة مخزّنة */
export function LastUpdated({ iso }: { iso: string }) {
  const { t, locale } = useI18n();
  const now = useNow();
  if (!now) return <span className="inline-block h-4 w-40 animate-pulse rounded bg-muted" aria-hidden />;
  const stale = now.getTime() - new Date(iso).getTime() > STALE_DAYS * 86_400_000;
  return (
    <span className={stale ? "text-closing-text" : undefined}>
      {fmt(t.facility.lastUpdated, { ago: timeAgo(t, locale, iso, now) })}
      {stale && ". "}
      {stale && t.facility.stale}
    </span>
  );
}
