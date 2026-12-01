import { cn } from "@/lib/utils";
import type { OpenStatus } from "@/lib/strings";

const DOT_CLASS: Record<OpenStatus, string> = {
  open: "bg-open",
  closing: "bg-closing",
  closed: "bg-closed",
};

const PILL_CLASS: Record<OpenStatus, string> = {
  open: "bg-open/12 text-open-text",
  closing: "bg-closing/14 text-closing-text",
  closed: "bg-closed/14 text-closed-text",
};

type OpenStatusProps = {
  status: OpenStatus;
  /** النص المعروض، مثل «يغلق بعد 45 دقيقة» */
  label: string;
  size?: "sm" | "md";
  className?: string;
};

/** العنصر المميّز في الهوية: الحالة الحية — شارة بخلفية خفيفة ونقطة ملوّنة */
export function OpenStatusBadge({ status, label, size = "sm", className }: OpenStatusProps) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full font-semibold",
        size === "sm" ? "px-2.5 py-0.5 text-sm" : "px-3.5 py-1.5 text-base",
        PILL_CLASS[status],
        className,
      )}
    >
      <span aria-hidden className={cn("shrink-0 rounded-full", size === "sm" ? "size-2" : "size-2.5", DOT_CLASS[status])} />
      {label}
    </span>
  );
}
