"use client";

import type { WorkingPeriod } from "@/types/domain";
import { useI18n } from "@/i18n/client";
import { formatTimeRange } from "@/lib/arabic";
import { groupByDay, tripoliClock } from "@/lib/hours";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";

/** ساعات العمل لكل أيام الأسبوع، مع تمييز اليوم الحالي (بتوقيت طرابلس) */
export function HoursTable({ hours, is24_7 }: { hours: WorkingPeriod[]; is24_7: boolean }) {
  const { t, locale } = useI18n();
  const now = useNow();
  const today = now ? tripoliClock(now).day : null;

  if (is24_7) {
    return <p className="px-5 py-4 font-semibold text-open-text">{t.facility.allWeek}</p>;
  }

  const days = groupByDay(hours);
  return (
    <table className="w-full border-collapse text-base">
      <caption className="sr-only">{t.facility.hours}</caption>
      <tbody>
        {days.map((periods, day) => {
          const open = periods.filter((p) => !p.isClosed);
          const isToday = day === today;
          return (
            <tr key={day} className={cn("border-b border-line last:border-0", isToday && "bg-signal-soft font-bold")}>
              <th scope="row" className="py-2.5 ps-5 text-start font-medium">
                {t.days[day]}
                {isToday && (
                  <span className="ms-2 rounded-[4px] bg-board px-1.5 py-px text-xs font-semibold text-signal">{t.facility.today}</span>
                )}
              </th>
              <td className="py-2.5 pe-5 text-end">
                {open.length === 0 ? (
                  <span className="text-closed-text">{t.facility.closedDay}</span>
                ) : (
                  <span className="flex flex-col items-end tabular-nums">
                    {open.map((p, i) => (
                      <span key={i}>{formatTimeRange(p.opensAt, p.closesAt, locale)}</span>
                    ))}
                  </span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
