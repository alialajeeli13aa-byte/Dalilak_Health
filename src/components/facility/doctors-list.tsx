"use client";

import { useMemo, useState } from "react";
import { ChevronLeft } from "lucide-react";
import type { PublicDoctor } from "@/types/domain";
import { Link } from "@/i18n/link";
import { useI18n } from "@/i18n/client";
import { pickName, plural } from "@/i18n";
import { formatTimeRange } from "@/lib/arabic";
import { cn } from "@/lib/utils";
import { DoctorAvatar } from "./doctor-avatar";

/** الأطباء مع تصفية حسب التخصص */
export function DoctorsList({ doctors }: { doctors: PublicDoctor[] }) {
  const { t, locale } = useI18n();
  const specialties = useMemo(() => {
    const map = new Map(doctors.map((d) => [d.specialty.id, d.specialty]));
    return [...map.values()].sort((a, b) =>
      pickName(locale, a.name, a.nameEn).localeCompare(pickName(locale, b.name, b.nameEn), locale),
    );
  }, [doctors, locale]);
  const [filter, setFilter] = useState<string | null>(null);
  const shown = filter ? doctors.filter((d) => d.specialty.id === filter) : doctors;

  if (doctors.length === 0) {
    return <p className="text-ink-muted">{t.doctors.none}</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      {specialties.length > 1 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="group" aria-label={t.doctors.specialtyFilter}>
          <Chip active={filter === null} onClick={() => setFilter(null)}>
            {t.doctors.allSpecialties}
          </Chip>
          {specialties.map((s) => (
            <Chip key={s.id} active={filter === s.id} onClick={() => setFilter(s.id)}>
              {pickName(locale, s.name, s.nameEn)}
            </Chip>
          ))}
        </div>
      )}
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
        {shown.map((d) => (
          <li
            key={d.id}
            className="relative flex gap-3 rounded-card border border-line bg-surface shadow-card p-4 transition-colors hover:border-primary/40"
          >
            <DoctorAvatar photo={d.photo} />
            <div className="flex min-w-0 flex-col gap-1">
              <h3 className="font-semibold">
                <Link href={`/d/${d.slug}`} className="after:absolute after:inset-0 hover:text-primary">
                  {t.common.doctorPrefix} {pickName(locale, d.fullName, d.fullNameEn)}
                </Link>
              </h3>
              <p className="text-sm text-ink-muted">
                {pickName(locale, d.specialty.name, d.specialty.nameEn)}
                {d.title ? ` · ${d.title}` : ""}
              </p>
              {d.schedules.length > 0 ? (
                <ul className="mt-1 flex flex-col text-sm">
                  {d.schedules.map((s) => (
                    <li key={s.id}>
                      <span className="font-medium">{t.days[s.day]}</span>:{" "}
                      <span className="tabular-nums">{formatTimeRange(s.startsAt, s.endsAt, locale)}</span>
                      {s.note ? ` (${s.note})` : ""}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-muted">{t.doctors.scheduleUnknown}</p>
              )}
              {d.otherPlaces > 0 && (
                <p className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-primary">
                  {plural(locale, d.otherPlaces, t.doctors.alsoAt)}
                  <ChevronLeft aria-hidden className="size-4 ltr:rotate-180" />
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-11 shrink-0 items-center rounded-lg border px-4 text-sm whitespace-nowrap transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.97] md:h-10",
        // المختار بمعنى «هنا»: خلفية صفراء خفيفة وحد بلون اللوح (CLAUDE.md §4)
        active ? "border-2 border-ink bg-signal-soft font-bold" : "border-line bg-surface font-medium hover:border-primary",
      )}
    >
      {children}
    </button>
  );
}
