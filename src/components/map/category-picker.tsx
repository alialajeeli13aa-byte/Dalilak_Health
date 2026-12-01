"use client";

import { Check } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { COMING_SOON_TYPES, FACILITY_TYPES, type FacilityType } from "@/lib/strings";
import { cn } from "@/lib/utils";
import { TypeIcon } from "@/components/facility/type-icon";
import { TYPE_COLORS } from "@/components/facility/type-shapes";

type Props = {
  value: FacilityType[];
  onToggle: (type: FacilityType | null) => void;
};

const soft = (type: FacilityType, pct: number) => `color-mix(in srgb, ${TYPE_COLORS[type]} ${pct}%, transparent)`;

/** الأقسام في الشاشات الكبيرة: شبكة بطاقات ملوّنة بلون كل نوع */
export function CategoryGrid({ value, onToggle }: Props) {
  const { t } = useI18n();
  return (
    <section aria-labelledby="categories-title" className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 id="categories-title" className="text-sm font-semibold text-ink-muted">
          {t.map.categories}
        </h2>
        {value.length > 0 && (
          <button type="button" onClick={() => onToggle(null)} className="text-sm font-semibold text-primary hover:underline">
            {t.map.showAll}
          </button>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {FACILITY_TYPES.map((type) => {
          const active = value.includes(type);
          const soon = COMING_SOON_TYPES.includes(type);
          return (
            <button
              key={type}
              type="button"
              aria-pressed={active}
              disabled={soon}
              onClick={() => onToggle(type)}
              style={active ? { borderColor: TYPE_COLORS[type], backgroundColor: soft(type, 10) } : undefined}
              className={cn(
                "card-lift relative flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-2xl border bg-surface px-1.5 py-2 text-center shadow-card disabled:opacity-50",
                active ? "border-2" : "border-line hover:border-primary/40",
              )}
            >
              <span className="grid size-10 place-items-center rounded-xl" style={{ backgroundColor: soft(type, 14) }}>
                <TypeIcon type={type} className="size-6" />
              </span>
              <span className="text-[0.8125rem] leading-tight font-semibold">{t.types[type]}</span>
              {active && (
                <span
                  aria-hidden
                  className="absolute end-1.5 top-1.5 grid size-4 place-items-center rounded-full text-white"
                  style={{ backgroundColor: TYPE_COLORS[type] }}
                >
                  <Check className="size-3" strokeWidth={3} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** الأقسام في الهاتف: شرائح كبيرة قابلة للتمرير، والمختارة بلون القسم */
export function CategoryChips({
  value,
  onToggle,
  openNow,
  onOpenNow,
}: Props & { openNow: boolean; onOpenNow: () => void }) {
  const { t } = useI18n();
  const base =
    "pointer-events-auto inline-flex h-11 shrink-0 items-center gap-2 rounded-full border ps-1.5 pe-4 text-sm font-semibold whitespace-nowrap shadow-float transition-colors";
  return (
    <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none]" role="group" aria-label={t.map.filters}>
      <button
        type="button"
        aria-pressed={openNow}
        onClick={onOpenNow}
        className={cn(base, "ps-3.5", openNow ? "border-open bg-open text-white" : "border-line bg-surface text-ink")}
      >
        <span aria-hidden className={cn("size-2.5 rounded-full", openNow ? "bg-white" : "bg-open")} />
        {t.common.openNow}
      </button>
      <button
        type="button"
        aria-pressed={value.length === 0}
        onClick={() => onToggle(null)}
        className={cn(base, "ps-4", value.length === 0 ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink")}
      >
        {t.common.all}
      </button>
      {FACILITY_TYPES.map((type) => {
        const active = value.includes(type);
        return (
          <button
            key={type}
            type="button"
            aria-pressed={active}
            disabled={COMING_SOON_TYPES.includes(type)}
            onClick={() => onToggle(type)}
            style={active ? { backgroundColor: TYPE_COLORS[type], borderColor: TYPE_COLORS[type] } : undefined}
            className={cn(base, active ? "text-white" : "border-line bg-surface text-ink")}
          >
            <span
              className="grid size-8 place-items-center rounded-full"
              style={{ backgroundColor: active ? "rgb(255 255 255 / 0.92)" : soft(type, 14) }}
            >
              <TypeIcon type={type} className="size-5" />
            </span>
            {t.types[type]}
          </button>
        );
      })}
    </div>
  );
}
