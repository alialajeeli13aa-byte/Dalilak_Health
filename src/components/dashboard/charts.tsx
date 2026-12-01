"use client";

import { useState, type ReactNode } from "react";
import { useI18n } from "@/i18n/client";
import { formatDate } from "@/lib/arabic";
import { cn } from "@/lib/utils";

/**
 * قائمة أعمدة أفقية لمقارنة كميات بين فئات (لون واحد: السلسلة واحدة، والاسم مكتوب بجانب كل عمود
 * فلا يعتمد المعنى على اللون). القيمة مكتوبة في نهاية كل عمود لأن القائمة قصيرة وتُقرأ كجدول.
 */
export function BarList({
  items,
  label,
  emptyText,
}: {
  items: { key: string; label: ReactNode; value: number; hint?: string }[];
  label: string;
  emptyText?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (items.every((i) => i.value === 0) && emptyText) return <p className="text-sm text-ink-muted">{emptyText}</p>;
  return (
    <ul aria-label={label} className="flex flex-col gap-2.5">
      {items.map((i) => (
        <li key={i.key} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_3rem] items-center gap-3 text-sm" title={i.hint}>
          <span className="truncate">{i.label}</span>
          <span className="h-2.5 rounded-full bg-muted" aria-hidden>
            <span
              className="block h-full rounded-full bg-primary"
              style={{ width: `${(i.value / max) * 100}%`, minWidth: i.value > 0 ? 4 : 0 }}
            />
          </span>
          <span className="text-end font-semibold tabular-nums">{i.value.toLocaleString("en")}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * أعمدة عمودية لسلسلة زمنية واحدة (يوم بيوم). المرور على العمود يُظهر التاريخ والقيمة،
 * وأعلى قيمة مكتوبة، ويوجد عرض جدولي للقراءة دون ألوان أو لقارئات الشاشة.
 */
export function ColumnChart({ title, points }: { title: string; points: { key: string; value: number }[] }) {
  const { t, locale } = useI18n();
  const formatDay = (key: string) => formatDate(key, { day: "numeric", month: "short" }, locale);
  const [hover, setHover] = useState<number | null>(null);
  const [asTable, setAsTable] = useState(false);
  const max = Math.max(1, ...points.map((p) => p.value));
  const peak = points.reduce((best, p, i) => (p.value > (points[best]?.value ?? -1) ? i : best), 0);
  const total = points.reduce((sum, p) => sum + p.value, 0);
  const shown = hover ?? peak;

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="font-semibold">{title}</span>
        <span className="text-sm text-ink-muted tabular-nums">{total.toLocaleString("en")}</span>
      </figcaption>
      {asTable ? (
        <div className="max-h-48 overflow-y-auto rounded-lg border border-line">
          <table className="w-full text-sm">
            <tbody>
              {points.map((p) => (
                <tr key={p.key} className="border-b border-line last:border-0">
                  <th scope="row" className="px-3 py-1 text-start font-normal">
                    {formatDay(p.key)}
                  </th>
                  <td className="px-3 py-1 text-end tabular-nums">{p.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative">
          {/* القيمة المعروضة: المرور الحالي أو الذروة */}
          <p className="mb-1 h-5 text-xs text-ink-muted" aria-live="polite">
            {points[shown] && (
              <>
                {formatDay(points[shown].key)}: <span className="font-semibold text-ink tabular-nums">{points[shown].value}</span>
              </>
            )}
          </p>
          <div className="flex h-28 items-end gap-[2px] border-b border-line" dir="ltr" onMouseLeave={() => setHover(null)}>
            {points.map((p, i) => (
              <button
                key={p.key}
                type="button"
                aria-label={`${formatDay(p.key)}: ${p.value}`}
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                className="group flex h-full min-w-0 flex-1 items-end focus-visible:outline-2"
              >
                <span
                  className={cn(
                    "block w-full rounded-t-[4px] transition-colors",
                    i === shown ? "bg-primary" : "bg-primary/55 group-hover:bg-primary",
                  )}
                  style={{ height: `${(p.value / max) * 100}%`, minHeight: p.value > 0 ? 3 : 0 }}
                />
              </button>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-ink-muted" dir="ltr">
            <span>{points[0] && formatDay(points[0].key)}</span>
            <span>{points.at(-1) && formatDay(points.at(-1)?.key ?? "")}</span>
          </div>
        </div>
      )}
      <button type="button" onClick={() => setAsTable((v) => !v)} className="self-start text-xs font-semibold text-primary hover:underline">
        {asTable ? t.admin.analytics.showChart : t.admin.analytics.showTable}
      </button>
    </figure>
  );
}
