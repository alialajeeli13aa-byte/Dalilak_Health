"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/i18n/client";

export function FacilityPageSkeleton() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label={t.common.loading}>
      <Skeleton className="h-4 w-40" />
      <div className="flex gap-3">
        <Skeleton className="size-12 rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-5 w-1/3" />
        </div>
      </div>
      <Skeleton className="h-6 w-28" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Skeleton className="h-80" />
        <Skeleton className="h-60" />
      </div>
    </div>
  );
}
