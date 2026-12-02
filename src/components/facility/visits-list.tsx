"use client";

import { CalendarDays, MapPin, Phone, Plane } from "lucide-react";
import type { PublicVisit } from "@/types/domain";
import { Link } from "@/i18n/link";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { pickName, plural } from "@/i18n";
import { formatDateRange, telHref } from "@/lib/arabic";
import { addDays, tripoliDate } from "@/lib/hours";
import { facilityPath } from "@/lib/links";
import { useNow } from "@/lib/use-now";
import { DoctorAvatar } from "./doctor-avatar";

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);
}

/** «موجود الآن» / «يبدأ غداً» / «يبدأ بعد 5 أيام» */
function VisitTiming({ visit }: { visit: PublicVisit }) {
  const { t, locale } = useI18n();
  const now = useNow();
  if (!now) return <span className="inline-block h-5 w-24 animate-pulse rounded bg-muted" aria-hidden />;
  const today = tripoliDate(now);
  if (visit.startsOn <= today && today <= visit.endsOn) {
    const left = daysBetween(today, visit.endsOn);
    return (
      // حالة حية: إشارة مربعة بجانب نص عريض، مثل «مفتوح الآن»
      <span className="inline-flex w-fit items-center gap-2 text-sm font-bold text-open-text">
        <span aria-hidden className="size-2.5 shrink-0 rounded-[2px] bg-open" />
        {t.visits.presentNow}
        {left === 0 ? t.visits.lastDay : ""}
      </span>
    );
  }
  const label =
    visit.startsOn === addDays(today, 1)
      ? t.visits.startsTomorrow
      : plural(locale, daysBetween(today, visit.startsOn), t.visits.startsIn);
  return <span className="w-fit text-sm font-bold text-primary">{label}</span>;
}

export function VisitsList({ visits, showFacility = true }: { visits: PublicVisit[]; showFacility?: boolean }) {
  const { t, locale } = useI18n();
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
      {visits.map((v) => (
        <li key={v.id} className="relative flex flex-col gap-3 rounded-card border border-line bg-surface shadow-card p-4">
          <div className="flex items-start gap-3">
            <DoctorAvatar photo={v.doctor.photo} />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h3 className="font-semibold">
                <Link href={`/d/${v.doctor.slug}`} className="after:absolute after:inset-0 hover:text-primary">
                  {t.common.doctorPrefix} {pickName(locale, v.doctor.fullName, v.doctor.fullNameEn)}
                </Link>
              </h3>
              <p className="text-sm text-ink-muted">
                {pickName(locale, v.doctor.specialty.name, v.doctor.specialty.nameEn)}
                {v.doctor.title ? ` · ${v.doctor.title}` : ""}
              </p>
              <VisitTiming visit={v} />
            </div>
          </div>
          <dl className="grid gap-1.5 text-sm">
            <div className="flex items-center gap-2">
              <dt className="sr-only">{t.visits.period}</dt>
              <CalendarDays aria-hidden className="size-4 text-ink-muted" />
              <dd className="font-medium">{formatDateRange(v.startsOn, v.endsOn, locale)}</dd>
            </div>
            {v.visitingFrom && (
              <div className="flex items-center gap-2">
                <dt className="sr-only">{t.visits.from}</dt>
                <Plane aria-hidden className="size-4 text-ink-muted rtl:-scale-x-100" />
                <dd>{fmt(t.visits.comingFrom, { place: v.visitingFrom })}</dd>
              </div>
            )}
            {showFacility && (
              <div className="flex items-center gap-2">
                <dt className="sr-only">{t.visits.place}</dt>
                <MapPin aria-hidden className="size-4 text-ink-muted" />
                <dd className="relative z-10">
                  <Link href={facilityPath(v.facility.slug)} className="font-medium text-primary hover:underline">
                    {pickName(locale, v.facility.name, v.facility.nameEn)}
                  </Link>
                  <span className="text-ink-muted"> · {pickName(locale, v.facility.cityName, v.facility.cityNameEn)}</span>
                </dd>
              </div>
            )}
          </dl>
          {v.note && <p className="text-sm text-ink-muted">{v.note}</p>}
          {v.facility.phone && (
            <a
              href={telHref(v.facility.phone)}
              className="relative z-10 mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Phone aria-hidden className="size-4" />
              {t.visits.callToBook}
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
