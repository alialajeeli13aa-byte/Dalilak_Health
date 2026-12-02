"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

export type SheetSnap = "peek" | "half" | "full";

const SHEET_VH = 0.88;
const ORDER: SheetSnap[] = ["peek", "half", "full"];

/** إزاحة اللوحة بالبكسل لكل حالة (0 = مفتوحة بالكامل) */
function offsets(viewport: number, peek: number): Record<SheetSnap, number> {
  const sheet = viewport * SHEET_VH;
  return { full: 0, half: Math.max(0, sheet - viewport * 0.5), peek: Math.max(0, sheet - peek) };
}

const SNAP_CSS: Record<SheetSnap, string> = {
  full: "0px",
  half: `calc(${SHEET_VH * 100}dvh - 50dvh)`,
  peek: `calc(${SHEET_VH * 100}dvh - var(--sheet-peek))`,
};

/**
 * في الهاتف: لوحة سفلية تُسحب للأعلى (3 مستويات). في الشاشات الكبيرة: تكملة اللوحة العائمة تحت البحث.
 */
export function BottomSheet({
  snap,
  onSnapChange,
  title,
  toolbar,
  children,
}: {
  snap: SheetSnap;
  onSnapChange: (snap: SheetSnap) => void;
  title: string;
  /** أدوات تحت العنوان (المدينة والمسافة) — خارج زر السحب */
  toolbar?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useI18n();
  const [dragOffset, setDragOffset] = useState<number | null>(null);
  const drag = useRef<{ startY: number; base: number; moved: boolean } | null>(null);

  function peekPx(el: HTMLElement) {
    return parseFloat(getComputedStyle(el).getPropertyValue("--sheet-peek")) || 136;
  }

  function onPointerDown(e: PointerEvent<HTMLButtonElement>) {
    if (window.matchMedia("(min-width: 768px)").matches) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const base = offsets(window.innerHeight, peekPx(e.currentTarget))[snap];
    drag.current = { startY: e.clientY, base, moved: false };
  }

  function onPointerMove(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d) return;
    const dy = e.clientY - d.startY;
    if (Math.abs(dy) > 6) d.moved = true;
    if (!d.moved) return;
    const max = offsets(window.innerHeight, peekPx(e.currentTarget)).peek;
    setDragOffset(Math.min(max, Math.max(0, d.base + dy)));
  }

  function onPointerUp(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.moved || dragOffset === null) {
      // ضغطة دون سحب: ننتقل إلى المستوى التالي
      onSnapChange(ORDER[(ORDER.indexOf(snap) + 1) % ORDER.length]);
      setDragOffset(null);
      return;
    }
    const o = offsets(window.innerHeight, peekPx(e.currentTarget));
    const nearest = ORDER.reduce((best, s) => (Math.abs(o[s] - dragOffset) < Math.abs(o[best] - dragOffset) ? s : best), snap);
    onSnapChange(nearest);
    setDragOffset(null);
  }

  return (
    <section
      aria-label={t.map.list}
      style={{ "--sheet-y": dragOffset === null ? SNAP_CSS[snap] : `${dragOffset}px` } as React.CSSProperties}
      className={cn(
        "pointer-events-auto fixed inset-x-0 bottom-0 z-[600] flex h-[88dvh] flex-col rounded-t-[14px] border-t border-line bg-background shadow-float",
        "max-md:translate-y-(--sheet-y) motion-safe:transition-transform motion-safe:duration-200",
        dragOffset !== null && "transition-none!",
        "md:relative md:inset-auto md:z-auto md:h-auto md:min-h-0 md:flex-1 md:rounded-none md:border-t-0 md:shadow-none",
      )}
    >
      <button
        type="button"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          drag.current = null;
          setDragOffset(null);
        }}
        aria-expanded={snap !== "peek"}
        aria-label={`${title} — ${t.map.sheetHint}`}
        className="flex w-full shrink-0 touch-none flex-col items-center gap-2 px-4 pt-2 pb-2 md:pointer-events-none md:items-start md:pt-4"
      >
        <span aria-hidden className="h-1.5 w-10 rounded-full bg-line md:hidden" />
        <span className="text-lg font-bold">{title}</span>
      </button>
      {/* إعلان عدد النتائج لقارئ الشاشة: منفصل عن الزر لأن aria-label يغطي محتواه */}
      <p role="status" className="sr-only">
        {title}
      </p>
      {toolbar && <div className="shrink-0 px-4 pb-3">{toolbar}</div>}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
    </section>
  );
}
