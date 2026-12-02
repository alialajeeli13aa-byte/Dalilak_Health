"use client";

import { useMemo, useState } from "react";
import type { PublicVisit } from "@/types/domain";
import { useI18n } from "@/i18n/client";
import { pickName } from "@/i18n";
import { VisitsList } from "@/components/facility/visits-list";
import { CityChips } from "@/components/layout/city-chips";
import { EmptyState } from "@/components/layout/illustration";

export function VisitsBoard({ visits }: { visits: PublicVisit[] }) {
  const { t, locale } = useI18n();
  const [city, setCity] = useState<string | null>(null);
  const cities = useMemo(() => {
    const map = new Map<string, { slug: string; name: string; count: number }>();
    for (const v of visits) {
      const c = map.get(v.facility.citySlug) ?? {
        slug: v.facility.citySlug,
        name: pickName(locale, v.facility.cityName, v.facility.cityNameEn),
        count: 0,
      };
      c.count++;
      map.set(c.slug, c);
    }
    return [...map.values()];
  }, [visits, locale]);

  const shown = city ? visits.filter((v) => v.facility.citySlug === city) : visits;

  if (visits.length === 0) {
    return <EmptyState illustration="visiting-doctor">{t.visitingPage.none}</EmptyState>;
  }

  return (
    <div className="flex flex-col gap-4">
      {cities.length > 1 && <CityChips cities={cities} value={city} onChange={setCity} allLabel={t.visitingPage.allCities} />}
      {/* المفتاح بالمدينة: تلاشٍ قصير عند تغييرها */}
      <div key={city ?? "all"} className="animate-in fade-in-0 duration-200">
        <VisitsList visits={shown} />
      </div>
    </div>
  );
}
