"use client";

import { Check, LayoutGrid } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { COMING_SOON_TYPES, FACILITY_TYPES, type FacilityType } from "@/lib/strings";
import { cn } from "@/lib/utils";
import { TypeIcon } from "@/components/facility/type-icon";

type Props = {
  value: FacilityType[];
  onToggle: (type: FacilityType | null) => void;
};

/**
 * الأقسام في الشاشات الكبيرة: شبكة لوحات بيضاء، في كل واحدة الشكل المصمت للقسم.
 * المختار: خلفية صفراء خفيفة مع حد بلون اللوح (الأصفر وحده لا يكفي تبايناً على الأبيض).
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
              className={cn(
                "relative flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-lg border bg-surface px-1.5 py-2 text-center transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.97] disabled:opacity-50 disabled:active:scale-100",
                active ? "border-2 border-ink bg-signal-soft" : "border-line hover:border-primary",
              )}
            >
              <TypeIcon type={type} className="size-9" />
              <span className="text-[0.8125rem] leading-tight font-semibold">{t.types[type]}</span>
              {active && (
                <span aria-hidden className="absolute end-1.5 top-1.5 grid size-4 place-items-center rounded-[3px] bg-ink text-signal">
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
            <span className={cn(tile(active), "rounded-[10px]")}>
              <TypeIcon type={type} className="size-11" />
            </span>
            <span className={label(active)}>{t.types[type]}</span>
          </button>
        );
      })}
    </div>
  );
}
