"use client";

import type { DutyWindow, WorkingPeriod } from "@/types/domain";
import { useI18n } from "@/i18n/client";
import { getOpenState } from "@/lib/hours";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";
import { OpenStatusBadge } from "./open-status";

/** الحالة الحية تُحسب في المتصفح بالوقت الحالي، فتبقى صحيحة حتى لو كانت الصفحة مخزّنة */
export function LiveStatus({
  hours,
  is24_7,
  duties = [],
  size = "sm",
  tone,
  className,
}: {
  hours: WorkingPeriod[];
  is24_7: boolean;
  duties?: DutyWindow[];
  size?: "sm" | "md";
  tone?: "default" | "board";
  className?: string;
}) {
  const { locale } = useI18n();
  const now = useNow();
  if (!now) {
    return (
      <span
        aria-hidden
        className={cn("inline-block animate-pulse rounded bg-muted", size === "sm" ? "h-5 w-28" : "h-6 w-36", tone === "board" && "bg-board-ink/15", className)}
      />
    );
  }
  const state = getOpenState(hours, is24_7, now, duties, locale);
  return <OpenStatusBadge status={state.status} label={state.label} size={size} tone={tone} className={className} />;
}
