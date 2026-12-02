"use client";

import { useState, useSyncExternalStore } from "react";
import type { FacilitySummary } from "@/types/domain";
import { Link } from "@/i18n/link";
import { useI18n } from "@/i18n/client";
import { pickName } from "@/i18n";
import { CallButton, DirectionsButton } from "@/components/facility/contact-actions";
import { dutyDayLabel, dutyTimeRange } from "@/components/facility/duty-schedule";
import { LiveStatus } from "@/components/facility/live-status";
import { TypeBadgeIcon } from "@/components/facility/type-icon";
import { CityChips } from "@/components/layout/city-chips";
import { EmptyState } from "@/components/layout/illustration";
import { Skeleton } from "@/components/ui/skeleton";
import { facilityPath } from "@/lib/links";
import { useNow } from "@/lib/use-now";

type CityGroup = { slug: string; name: string; pharmacies: FacilitySummary[] };

const noopSubscribe = () => () => {};
function readStoredCity(): string | null {
  try {
    return localStorage.getItem("city");
  } catch {
    return null;
  }
}

/** الترتيب: المناوبة الآن ← 24 ساعة ← المناوبة القادمة (الأقرب أولاً) */
function rank(p: FacilitySummary, t: number): number {
  if (p.duties.some((d) => Date.parse(d.startsAt) <= t && t < Date.parse(d.endsAt))) return 0;
  if (p.is24_7) return 1;
  const next = p.duties.find((d) => Date.parse(d.startsAt) > t);
  return next ? 2 + (Date.parse(next.startsAt) - t) / 1e12 : 9;
}

export function DutyBoard({ cities }: { cities: CityGroup[] }) {
  const { t, locale } = useI18n();
  const stored = useSyncExternalStore(noopSubscribe, readStoredCity, () => null);
  const [chosen, setChosen] = useState<string | null>(null);
  const now = useNow();
  const city = cities.find((c) => c.slug === (chosen ?? stored)) ?? cities[0];

  if (!city) {
    return <EmptyState illustration="night-pharmacy">{t.onDutyPage.none}</EmptyState>;
  }

  return (
    <div className="flex flex-col gap-5">
      <CityChips cities={cities.map((c) => ({ slug: c.slug, name: c.name }))} value={city.slug} onChange={(s) => s && setChosen(s)} />

      {!now ? (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-44 rounded-card" />
          ))}
        </div>
      ) : (
        // المفتاح بالمدينة: عند تغييرها تظهر القائمة الجديدة بتلاشٍ قصير بدل التبدّل المفاجئ
        <ul key={city.slug} className="grid animate-in fade-in-0 grid-cols-[minmax(0,1fr)] gap-3 duration-200 md:grid-cols-2">
          {[...city.pharmacies]
            .sort((a, b) => rank(a, now.getTime()) - rank(b, now.getTime()))
            .map((p) => {
              const time = now.getTime();
              const next = p.duties.find((d) => Date.parse(d.endsAt) > time);
              const name = pickName(locale, p.name, p.nameEn);
              return (
                <li key={p.id} className="relative flex flex-col gap-3.5 rounded-card border border-line bg-surface shadow-card p-4">
                  <div className="flex items-start gap-3">
                    <TypeBadgeIcon type={p.type} />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <h2 className="font-semibold">
                        <Link href={facilityPath(p.slug)} className="after:absolute after:inset-0 hover:text-primary">
                          {name}
                        </Link>
                      </h2>
                      <p className="truncate text-sm text-ink-muted">
                        {locale === "ar" ? p.address : pickName(locale, p.cityName, p.cityNameEn)}
                      </p>
                      <LiveStatus hours={p.hours} is24_7={p.is24_7} duties={p.duties} className="mt-1" />
                      {!p.is24_7 && next && Date.parse(next.startsAt) > time && (
                        <p className="text-sm text-ink-muted">
                          {t.duty.next} <span className="font-medium text-ink">{dutyDayLabel(next.startsAt, now, t, locale)}</span>{" "}
                          <span className="tabular-nums">{dutyTimeRange(next, locale)}</span>
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="relative z-10 grid grid-cols-2 gap-2">
                    <CallButton facility={{ ...p, name }} size="sm" className="h-10" />
                    <DirectionsButton facility={{ ...p, name }} size="sm" className="h-10" />
                  </div>
                </li>
              );
            })}
        </ul>
      )}
    </div>
  );
}
