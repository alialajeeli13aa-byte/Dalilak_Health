import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type PillTone = "ok" | "warn" | "danger" | "muted" | "info";

const TONES: Record<PillTone, string> = {
  ok: "bg-open/15 text-open-text",
  warn: "bg-closing/15 text-closing-text",
  danger: "bg-destructive/10 text-destructive",
  muted: "bg-muted text-closed-text",
  info: "bg-primary-soft text-primary",
};

/** شارة حالة صغيرة (الترخيص، الطلبات، الاشتراكات) */
export function StatusPill({ tone, children, className }: { tone: PillTone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", TONES[tone], className)}>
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
