import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type PillTone = "ok" | "warn" | "danger" | "muted" | "info";

const TEXT: Record<PillTone, string> = {
  ok: "text-open-text",
  warn: "text-closing-text",
  danger: "text-danger",
  muted: "text-closed-text",
  info: "text-primary",
};

const DOT: Record<PillTone, string> = {
  ok: "bg-open",
  warn: "bg-closing",
  danger: "bg-danger",
  muted: "bg-closed",
  info: "bg-primary",
};

/** حالة صغيرة (الترخيص، الطلبات، الاشتراكات): إشارة مربعة بجانب نص عريض، مثل الحالة الحية */
export function StatusPill({ tone, children, className }: { tone: PillTone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex w-fit items-center gap-1.5 text-xs font-bold", TEXT[tone], className)}>
      <span aria-hidden className={cn("size-2 shrink-0 rounded-[2px]", DOT[tone])} />
      {children}
    </span>
  );
}

/** لون حالة الترخيص */
export const LICENSE_TONE = {
  missing: "danger",
  pending: "warn",
  approved: "ok",
  rejected: "danger",
  expired: "danger",
} as const satisfies Record<string, PillTone>;

/** لون حالة طلب الاشتراك */
export const REQUEST_TONE = { pending: "warn", approved: "ok", rejected: "danger" } as const satisfies Record<string, PillTone>;
