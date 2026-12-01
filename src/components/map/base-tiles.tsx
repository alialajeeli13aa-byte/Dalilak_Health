"use client";

import { useRef, useState } from "react";
import { TileLayer } from "react-leaflet";
import { useResolvedTheme } from "@/components/layout/theme";
import { getTileConfig, LIBYA_MAP_OPTIONS, OSM_URL, osmTiles } from "./tiles";

/** بعد هذا العدد من البلاطات الفاشلة نرجع إلى OSM */
const MAX_TILE_ERRORS = 3;

/**
 * طبقة البلاطات المشتركة لكل الخرائط (يتحدد المزوّد حسب البيئة والمظهر).
 * إذا رفض المزوّد البلاطات (مثلاً متصفح أو إضافة تحذف الـ Referer فيرد Stadia بـ 401)،
 * نتحوّل تلقائياً إلى OpenStreetMap حتى لا تظهر الخريطة فارغة.
 */
export function BaseTiles() {
  const dark = useResolvedTheme() === "dark";
  const [fallback, setFallback] = useState(false);
  const errors = useRef(0);
  const tiles = fallback ? osmTiles(dark) : getTileConfig(dark);
  const usingOsm = tiles.url === OSM_URL;

  return (
    <TileLayer
      key={`${tiles.url}|${tiles.className}`}
      url={tiles.url}
      attribution={tiles.attribution}
      subdomains={tiles.subdomains}
      className={tiles.className}
      bounds={LIBYA_MAP_OPTIONS.maxBounds}
      referrerPolicy="strict-origin-when-cross-origin"
      noWrap
      eventHandlers={{
        tileerror: () => {
          if (usingOsm) return;
          errors.current += 1;
          if (errors.current >= MAX_TILE_ERRORS) setFallback(true);
        },
      }}
    />
  );
}
