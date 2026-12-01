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
import { TYPE_COLORS } from "./type-shapes";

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
        "card-lift group relative flex flex-col gap-3.5 overflow-hidden rounded-card border bg-surface p-4 shadow-card",
        selected ? "border-primary/60 ring-2 ring-primary/20" : "border-line hover:border-primary/35",
      )}
    >
      {/* شريط لون القسم على حافة البطاقة */}
      <span aria-hidden className="absolute inset-y-0 start-0 w-1" style={{ backgroundColor: TYPE_COLORS[facility.type] }} />
      <div className="flex items-start gap-3">
        <TypeBadgeIcon type={facility.type} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-start gap-2">
            <Heading className="min-w-0 flex-1 text-base leading-snug font-semibold">
              <Link
                href={facilityPath(facility.slug)}
                className="rounded-sm after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring group-hover:text-primary"
              >
                {name}
              </Link>
              {facility.showVerified && (
                <BadgeCheck aria-label={t.common.verified} className="ms-1 inline size-4 align-[-2px] text-primary" />
              )}
            </Heading>
            {facility.distanceM !== undefined && (
              <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-ink-muted tabular-nums">
                {formatDistance(facility.distanceM, locale)}
              </span>
            )}
          </div>
          <p className="flex min-w-0 items-center gap-1.5 text-sm text-ink-muted">
            <span
              className="shrink-0 rounded-md px-1.5 py-px text-xs font-semibold text-ink"
              style={{ backgroundColor: `color-mix(in srgb, ${TYPE_COLORS[facility.type]} 13%, transparent)` }}
            >
              {t.types[facility.type]}
            </span>
            <MapPin aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate">{place}</span>
          </p>
          <LiveStatus hours={facility.hours} is24_7={facility.is24_7} duties={facility.duties} className="mt-1" />
        </div>
      </div>
      {/* فوق رابط البطاقة حتى تعمل الأزرار وحدها */}
      <div className="relative z-10 grid grid-cols-2 gap-2">
        <CallButton facility={{ ...facility, name }} size="sm" className="h-10" />
        <DirectionsButton facility={{ ...facility, name }} size="sm" className="h-10" />
      </div>
    </article>
  );
}

export function FacilityCardSkeleton() {
  return (
    <div className="flex flex-col gap-3.5 rounded-card border border-line bg-surface shadow-card p-4" aria-hidden>
      <div className="flex gap-3">
        <Skeleton className="size-11 rounded-xl" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-6 w-28 rounded-full" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
      </div>
    </div>
  );
}
