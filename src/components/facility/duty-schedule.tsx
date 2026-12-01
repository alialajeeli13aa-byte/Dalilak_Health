"use client";

import type { DutyWindow } from "@/types/domain";
import type { Dictionary, Locale } from "@/i18n";
import { useI18n } from "@/i18n/client";
import { formatDate, formatTime } from "@/lib/arabic";
import { addDays, tripoliDate, tripoliTimeOf } from "@/lib/hours";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";

const WEEKDAY_INDEX: Record<number, number> = { 6: 0, 0: 1, 1: 2, 2: 3, 3: 4, 4: 5, 5: 6 };

/** اسم اليوم نسبةً إلى اليوم الحالي: الليلة / غداً / الأحد 16 نوفمبر */
export function dutyDayLabel(startsAt: string, now: Date, t: Dictionary, locale: Locale): string {
  const day = tripoliDate(new Date(startsAt));
  const today = tripoliDate(now);
  if (day === today) return t.duty.tonight;
  if (day === addDays(today, 1)) return t.duty.tomorrow;
  const jsDay = new Date(`${day}T12:00:00Z`).getUTCDay();
  return `${t.days[WEEKDAY_INDEX[jsDay] ?? 0]} ${formatDate(day, { day: "numeric", month: "long" }, locale)}`;
}

export function dutyTimeRange(d: DutyWindow, locale: Locale): string {
  return `${formatTime(tripoliTimeOf(d.startsAt), locale)} – ${formatTime(tripoliTimeOf(d.endsAt), locale)}`;
}

/** جدول المناوبات القادمة لصيدلية */
export function DutySchedule({ duties }: { duties: DutyWindow[] }) {
  const { t, locale } = useI18n();
  const now = useNow();
  if (duties.length === 0) {
    return <p className="text-ink-muted">{t.duty.none}</p>;
  }
  if (!now) return <div className="h-24 animate-pulse rounded-lg bg-muted" aria-hidden />;

  const time = now.getTime();
  return (
    <ul className="flex flex-col gap-2">
      {duties.slice(0, 6).map((d) => {
        const current = Date.parse(d.startsAt) <= time && time < Date.parse(d.endsAt);
        return (
          <li
            key={d.startsAt}
            className={cn(
              "flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-3",
              current ? "border-open/40 bg-open/8" : "border-line",
            )}
          >
            <span className="font-semibold">{current ? t.duty.now : dutyDayLabel(d.startsAt, now, t, locale)}</span>
            <span className="text-ink-muted tabular-nums">{dutyTimeRange(d, locale)}</span>
          </li>
        );
      })}
    </ul>
  );
}
