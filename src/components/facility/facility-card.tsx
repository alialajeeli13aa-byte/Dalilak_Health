"use client";

import { BadgeCheck, MapPin } from "lucide-react";
import type { FacilitySummary } from "@/types/domain";
import { Link } from "@/i18n/link";
import { useI18n } from "@/i18n/client";
import { pickName } from "@/i18n";
import { formatDistance } from "@/lib/arabic";
import { facilityPath } from "@/lib/links";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { CallButton, DirectionsButton } from "./contact-actions";
import { LiveStatus } from "./live-status";
import { TypeBadgeIcon } from "./type-icon";

type Props = {
  facility: FacilitySummary;
  selected?: boolean;
  onSelect?: () => void;
  headingLevel?: "h2" | "h3";
};

/** الترتيب: الاسم ← النوع والمسافة ← الحالة الحية ← اتصل والاتجاهات. الضغط على البطاقة يفتح صفحة المنشأة */
export function FacilityCard({ facility, selected = false, onSelect, headingLevel: Heading = "h3" }: Props) {
  const { t, locale } = useI18n();
  const name = pickName(locale, facility.name, facility.nameEn);
  const city = pickName(locale, facility.cityName, facility.cityNameEn);
  // العنوان المكتوب بالعربية فقط، فنعرض المدينة في النسخة الإنجليزية
  const place = locale === "ar" ? facility.address || city : city;
  return (
    <article
      data-facility-id={facility.id}
      onMouseEnter={onSelect}
      className={cn(
        "card-lift group relative flex flex-col gap-3.5 overflow-hidden rounded-card border bg-surface p-4",
        // المختارة (من الخريطة): حد بلون اللوح وحلقة صفراء — المعنى نفسه في كل الواجهة
        selected ? "border-ink ring-3 ring-signal" : "border-line hover:border-primary",
      )}
    >
      <div className="flex items-start gap-3">
        <TypeBadgeIcon type={facility.type} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Heading className="text-[1.0625rem] leading-snug font-bold">
            <Link
              href={facilityPath(facility.slug)}
              className="rounded-sm after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring"
            >
              {name}
            </Link>
            {facility.showVerified && (
              <BadgeCheck aria-label={t.common.verified} className="ms-1 inline size-4 align-[-2px] text-primary" />
            )}
          </Heading>
          {/* النوع والمسافة (CLAUDE.md §5)، والمسافة بوزن عريض لأنها ما يقارن به المستعجل */}
          <p className="text-sm text-ink-muted">
            {t.types[facility.type]}
            {facility.distanceM !== undefined && (
              <>
                {" · "}
                <span className="font-bold text-ink tabular-nums">{formatDistance(facility.distanceM, locale)}</span>
              </>
            )}
          </p>
          <p className="flex min-w-0 items-center gap-1.5 text-sm text-ink-muted">
            <MapPin aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate">{place}</span>
          </p>
          <LiveStatus hours={facility.hours} is24_7={facility.is24_7} duties={facility.duties} className="mt-1" />
        </div>
      </div>
      {/* فوق رابط البطاقة حتى تعمل الأزرار وحدها */}
      <div className="relative z-10 grid grid-cols-2 gap-2">
        <CallButton facility={{ ...facility, name }} size="sm" className="h-11 md:h-10" />
        <DirectionsButton facility={{ ...facility, name }} size="sm" className="h-11 md:h-10" />
      </div>
    </article>
  );
}

export function FacilityCardSkeleton() {
  return (
    <div className="flex flex-col gap-3.5 rounded-card border border-line bg-surface shadow-card p-4" aria-hidden>
      <div className="flex gap-3">
        <Skeleton className="size-12 rounded-lg" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-5 w-28" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Skeleton className="h-11 md:h-10" />
        <Skeleton className="h-11 md:h-10" />
      </div>
    </div>
  );
}
