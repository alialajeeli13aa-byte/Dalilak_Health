import { cn } from "@/lib/utils";
import type { OpenStatus } from "@/lib/strings";

const DOT_CLASS: Record<OpenStatus, string> = {
  open: "bg-open",
  closing: "bg-closing",
  closed: "bg-closed",
};

const TEXT_CLASS: Record<OpenStatus, string> = {
  open: "text-open-text",
  closing: "text-closing-text",
  closed: "text-closed-text",
};

type OpenStatusProps = {
  status: OpenStatus;
  /** النص المعروض، مثل «يغلق بعد 45 دقيقة» */
  label: string;
  size?: "sm" | "md";
  /** board: فوق لوح الإرشاد الداكن — النص أبيض والإشارة وحدها ملوّنة */
  tone?: "default" | "board";
  className?: string;
};

/** الحالة الحية: إشارة مربعة صغيرة (مثل ضوء اللافتة) بجانب نص عريض — دون خلفية (CLAUDE.md §4) */
export function OpenStatusBadge({ status, label, size = "sm", tone = "default", className }: OpenStatusProps) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-2 font-bold",
        size === "sm" ? "text-sm" : "text-base",
        tone === "board" ? "text-board-ink" : TEXT_CLASS[status],
        className,
      )}
    >
      <span aria-hidden className={cn("shrink-0 rounded-[2px]", size === "sm" ? "size-2.5" : "size-3", DOT_CLASS[status])} />
      {label}
    </span>
  );
}
