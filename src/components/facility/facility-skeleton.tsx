"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/i18n/client";

export function FacilityPageSkeleton() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label={t.common.loading}>
      <Skeleton className="h-4 w-40" />
      {/* بشكل رأس اللوح الداكن حتى لا تقفز الصفحة عند التحميل */}
      <div className="hero-surface flex flex-col gap-4 rounded-card p-5 md:p-7">
        <div className="flex gap-4">
          <Skeleton className="size-16 rounded-lg bg-board-ink/15" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-8 w-2/3 bg-board-ink/15" />
            <Skeleton className="h-5 w-1/3 bg-board-ink/15" />
          </div>
        </div>
        <Skeleton className="h-9 w-40 rounded-lg bg-board-ink/15" />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Skeleton className="h-80" />
        <Skeleton className="h-60" />
      </div>
    </div>
  );
}
