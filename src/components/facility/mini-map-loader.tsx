"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import { MapBoundary } from "@/components/map/map-boundary";

// تُحمّل بعد المحتوى ودون SSR
const MiniMap = dynamic(() => import("@/components/map/mini-map"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-muted" />,
});

export function MiniMapLoader(props: ComponentProps<typeof MiniMap>) {
  return (
    <MapBoundary>
      <MiniMap {...props} />
    </MapBoundary>
  );
}
