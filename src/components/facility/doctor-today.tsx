"use client";

import { CalendarCheck } from "lucide-react";
import type { DoctorDetails } from "@/types/domain";
import { Link } from "@/i18n/link";
import { useI18n } from "@/i18n/client";
import { pickName } from "@/i18n";
import { formatTimeRange } from "@/lib/arabic";
import { toMinutes, tripoliClock } from "@/lib/hours";
import { facilityPath } from "@/lib/links";
import { useNow } from "@/lib/use-now";

/** «أين تجده اليوم؟» — من مواعيده في كل الأماكن، بتوقيت طرابلس */
export function DoctorToday({ places }: { places: DoctorDetails["places"] }) {
  const { t, locale } = useI18n();
  const now = useNow();
  if (!now) return <div className="h-20 animate-pulse rounded-card bg-muted" aria-hidden />;
  const { day, minutes } = tripoliClock(now);

  const today = places.flatMap(({ facility, schedules }) =>
    schedules
      .filter((s) => s.day === day)
      .map((s) => ({
        facility,
        s,
        state: minutes < toMinutes(s.startsAt) ? "later" : minutes < toMinutes(s.endsAt) ? "now" : "done",
      })),
  );

  return (
    <div className="flex flex-col gap-3 rounded-card border border-primary/20 bg-primary-soft p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-primary">
        <CalendarCheck aria-hidden className="size-5" />
        {t.doctorPage.whereToday}
      </h2>
      {today.length === 0 ? (
        <p className="text-ink">{t.doctorPage.noneToday}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {today.map(({ facility, s, state }) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface px-4 py-3">
              <Link href={facilityPath(facility.slug)} className="font-semibold hover:text-primary">
                {pickName(locale, facility.name, facility.nameEn)}
              </Link>
              <span className="flex items-center gap-2 text-sm">
                <span className="tabular-nums">{formatTimeRange(s.startsAt, s.endsAt, locale)}</span>
                {state === "now" && (
                  <span className="inline-flex items-center gap-1.5 font-bold text-open-text">
                    <span aria-hidden className="size-2.5 rounded-[2px] bg-open" />
                    {t.doctorPage.presentNow}
                  </span>
                )}
                {state === "done" && <span className="text-ink-muted">({t.doctorPage.shiftEnded})</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
