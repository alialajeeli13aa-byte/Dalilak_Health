import { Suspense } from "react";
import { MapExplorer } from "@/components/map/map-explorer";
import { Skeleton } from "@/components/ui/skeleton";
import { getCities } from "@/lib/data/public";

export default async function HomePage() {
  const cities = await getCities();
  return (
    <Suspense fallback={<MapPageSkeleton />}>
      <MapExplorer cities={cities} />
    </Suspense>
  );
}

function MapPageSkeleton() {
  return (
    <div className="grid h-dvh grid-rows-[auto_1fr] md:grid-cols-[400px_1fr]" aria-busy="true">
      <div className="flex flex-col gap-2 border-b border-line p-4">
        <Skeleton className="h-11" />
        <Skeleton className="h-11" />
        <Skeleton className="h-11 w-1/2" />
      </div>
      <div className="bg-muted md:row-span-2" />
    </div>
  );
}
