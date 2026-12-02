"use client";

import { Check, LayoutGrid } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { COMING_SOON_TYPES, FACILITY_TYPES, type FacilityType } from "@/lib/strings";
import { cn } from "@/lib/utils";
import { TypeIcon } from "@/components/facility/type-icon";
import { TYPE_COLORS } from "@/components/facility/type-shapes";

type Props = {
  value: FacilityType[];
  onToggle: (type: FacilityType | null) => void;
};

/**
 * الأقسام في الشاشات الكبيرة: بلاطة ممتلئة بلون القسم، فيها شكله الأبيض، والاسم تحتها.
 * المختار: حلقة صفراء حول البلاطة وعلامة صح، والاسم بوزن أعرض (الأصفر = «هنا» في كل الواجهة).
 */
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
      <div className="grid grid-cols-3 gap-x-2 gap-y-3">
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
              className="group/tile flex min-h-11 flex-col items-center gap-1.5 rounded-card px-1 py-1 text-center disabled:opacity-50"
            >
              <span
                style={{ backgroundColor: TYPE_COLORS[type] }}
                className={cn(
                  "relative grid size-14 place-items-center rounded-2xl transition-[transform,box-shadow] duration-150 group-hover/tile:ring-2 group-hover/tile:ring-line-strong group-active/tile:scale-95 group-disabled/tile:scale-100",
                  active && "ring-3 ring-signal ring-offset-2 ring-offset-surface group-hover/tile:ring-3 group-hover/tile:ring-signal",
                )}
              >
                <TypeIcon type={type} inverse className="size-8" />
                {active && (
                  <span aria-hidden className="absolute -end-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-ink text-signal">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                )}
              </span>
              <span className={cn("text-[0.8125rem] leading-tight", active ? "font-bold text-ink" : "font-semibold text-ink-muted")}>
                {t.types[type]}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/**
 * الأقسام في الهاتف: لوحات رمزية على لوح الإرشاد الداكن، مثل دليل الأقسام عند مدخل المستشفى.
 * المختار: حلقة صفراء حول الرمز واسمه بالأصفر.
 */
export function CategoryChips({
  value,
  onToggle,
  openNow,
  onOpenNow,
}: Props & { openNow: boolean; onOpenNow: () => void }) {
  const { t } = useI18n();
  const plate =
    "group/plate flex min-w-[62px] max-w-[80px] shrink-0 flex-col items-center gap-1 text-center text-[0.8125rem] leading-tight disabled:opacity-50";
  const label = (active: boolean) =>
    cn("transition-colors duration-150", active ? "font-bold text-signal" : "font-medium text-board-ink/85");
  const tile = (active: boolean) =>
    // انضغاط خفيف عند اللمس، والحلقة الصفراء تظهر بانتقال قصير
    cn(
      "grid size-11 place-items-center rounded-lg transition-[transform,box-shadow] duration-150 group-active/plate:scale-95 group-disabled/plate:scale-100",
      active && "ring-2 ring-signal ring-offset-2 ring-offset-board",
    );
  return (
    // تلاشٍ عند حافة النهاية يوحي بوجود أقسام أخرى، ومسافة في آخر الشريط حتى لا يبقى آخر قسم باهتاً
    <div
      className="-mx-3 flex gap-1.5 overflow-x-auto ps-3 pe-12 pt-1 pb-1 [scrollbar-width:none] ltr:[mask-image:linear-gradient(to_right,#000_82%,transparent)] rtl:[mask-image:linear-gradient(to_left,#000_82%,transparent)]"
      role="group"
      aria-label={t.map.filters}
    >
      <button type="button" aria-pressed={openNow} onClick={onOpenNow} className={plate}>
        <span className={cn(tile(openNow), "border-2", openNow ? "border-signal" : "border-board-ink/35")}>
          <span aria-hidden className="size-3 rounded-[2px] bg-open" />
        </span>
        <span className={label(openNow)}>{t.common.openNow}</span>
      </button>
      <button type="button" aria-pressed={value.length === 0} onClick={() => onToggle(null)} className={plate}>
        <span className={cn(tile(value.length === 0), "bg-board-ink/10")}>
          <LayoutGrid aria-hidden className="size-5 text-board-ink" />
        </span>
        <span className={label(value.length === 0)}>{t.common.all}</span>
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
            className={plate}
          >
            <span style={{ backgroundColor: TYPE_COLORS[type] }} className={cn(tile(active), "rounded-xl")}>
              <TypeIcon type={type} inverse className="size-7" />
            </span>
            <span className={label(active)}>{t.types[type]}</span>
          </button>
        );
      })}
    </div>
  );
}
