"use client";

import { Ambulance } from "lucide-react";
import { Link } from "@/i18n/link";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** زر الطوارئ: ظاهر دائماً في أعلى كل صفحة عامة */
export function EmergencyLink({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { t } = useI18n();
  return (
    <Link
      href="/emergency"
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emergency font-bold text-emergency-ink transition-opacity hover:opacity-90",
        compact ? "h-11 px-3 text-sm md:h-10" : "h-11 px-4",
        className,
      )}
    >
      <Ambulance aria-hidden className="size-[18px]" />
      {t.common.emergency}
    </Link>
  );
}
