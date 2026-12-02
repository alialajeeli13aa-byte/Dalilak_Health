"use client";

import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** شرائح اختيار المدينة (فلترة في المتصفح) */
export function CityChips({
  cities,
  value,
  onChange,
  allLabel,
}: {
  cities: { slug: string; name: string; count?: number }[];
  value: string | null;
  onChange: (slug: string | null) => void;
  allLabel?: string;
}) {
  const { t } = useI18n();
  const chip = (active: boolean) =>
    cn(
      "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg border px-4 text-sm whitespace-nowrap transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.97]",
      active ? "border-2 border-ink bg-signal-soft font-bold" : "border-line bg-surface font-medium hover:border-primary",
    );
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="group" aria-label={t.map.city}>
      {allLabel && (
        <button type="button" aria-pressed={value === null} onClick={() => onChange(null)} className={chip(value === null)}>
          {allLabel}
        </button>
      )}
      {cities.map((c) => (
        <button key={c.slug} type="button" aria-pressed={value === c.slug} onClick={() => onChange(c.slug)} className={chip(value === c.slug)}>
          {c.name}
          {c.count !== undefined && <span className="opacity-70 tabular-nums">{c.count}</span>}
        </button>
      ))}
    </div>
  );
}
