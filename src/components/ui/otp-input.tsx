"use client";

import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

/**
 * رمز تحقق من خانات منفصلة (6 افتراضياً): الكتابة تنتقل للخانة التالية، والحذف يرجع للسابقة،
 * واللصق يملأ كل الخانات. الأرقام من اليسار لليمين دائماً (dir="ltr") في اللغتين.
 */
export function OtpInput({
  value,
  onChange,
  length = 6,
  label,
  digitLabel,
  invalid,
  describedBy,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  /** اسم المجموعة لقارئ الشاشة */
  label: string;
  /** اسم كل خانة: يستلم رقمها (1..length) */
  digitLabel: (n: number) => string;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const focus = (i: number) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();
  const setAt = (i: number, d: string) => {
    const next = digits.slice();
    next[i] = d;
    onChange(next.join("").slice(0, length));
  };

  const fill = (from: number, text: string) => {
    const incoming = text.replace(/\D/g, "").slice(0, length - from);
    if (!incoming) return;
    const next = digits.slice();
    for (let k = 0; k < incoming.length; k++) next[from + k] = incoming[k];
    onChange(next.join(""));
    focus(from + incoming.length);
  };

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      if (digits[i]) setAt(i, "");
      else if (i > 0) {
        setAt(i - 1, "");
        focus(i - 1);
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focus(i - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focus(i + 1);
    }
  };

  const onPaste = (i: number, e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    fill(i, e.clipboardData.getData("text"));
  };

  return (
    <div role="group" aria-label={label} aria-describedby={describedBy} dir="ltr" className={cn("flex justify-center gap-2", className)}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={d}
          onChange={(e) => fill(i, e.target.value)}
          onKeyDown={(e) => onKeyDown(i, e)}
          onPaste={(e) => onPaste(i, e)}
          onFocus={(e) => e.target.select()}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={length}
          aria-label={digitLabel(i + 1)}
          aria-invalid={invalid || undefined}
          className={cn(
            "size-11 min-w-0 rounded-lg border-2 border-transparent bg-white text-center text-xl font-bold text-board tabular-nums outline-none transition-colors",
            "focus-visible:border-signal sm:size-14",
            d && "border-board/20",
            invalid && "border-danger",
          )}
        />
      ))}
    </div>
  );
}
