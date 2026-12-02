"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo, useRef, useState } from "react";
import { AttributionControl, CircleMarker, MapContainer, Marker, useMap } from "react-leaflet";
import type { FacilitySummary } from "@/types/domain";
import { useI18n } from "@/i18n/client";
import { pickName } from "@/i18n";
import type { FacilityType } from "@/lib/strings";
import { typeSvg } from "@/components/facility/type-shapes";
import { BaseTiles } from "./base-tiles";
import { LIBYA_MAP_OPTIONS } from "./tiles";

export type LatLng = { lat: number; lng: number };

type Props = {
  facilities: FacilitySummary[];
  center: LatLng;
  zoom: number;
  userLocation: LatLng | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** يتغيّر مع كل نتيجة جديدة: تتكبّر الخريطة على المنشآت الظاهرة */
  fitKey: string | null;
  /** يُستدعى عند جاهزية الخريطة، حتى تتحكم بها أزرار خارجها (التكبير والتصغير) */
  onReady?: (map: L.Map) => void;
};

function MapHandle({ onReady }: { onReady: (map: L.Map) => void }) {
  const map = useMap();
  useEffect(() => onReady(map), [map, onReady]);
  return null;
}

const iconCache = new Map<string, L.DivIcon>();
function markerIcon(type: FacilityType, selected: boolean): L.DivIcon {
  const key = `${type}:${selected}`;
  let icon = iconCache.get(key);
  if (!icon) {
    const size = selected ? 40 : 30;
    icon = L.divIcon({
      html: typeSvg(type, size, { selected }),
      className: "dalilak-marker",
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });
    iconCache.set(key, icon);
  }
  return icon;
}

/** حدود النتائج مع نقطة البداية */
function resultBounds(facilities: FacilitySummary[], origin: LatLng): L.LatLngBounds {
  return L.latLngBounds([[origin.lat, origin.lng], ...facilities.map((f) => [f.lat, f.lng] as L.LatLngTuple)]);
}

/**
 * هوامش التكبير على النتائج: الواجهة العائمة تغطي جزءاً من الخريطة — الرأس واللوحة السفلية في الهاتف،
 * واللوحة الجانبية في الشاشات الكبيرة (يميناً في العربية ويساراً في الإنجليزية)
 */
function fitOptions(): L.FitBoundsOptions {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = !window.matchMedia("(min-width: 768px)").matches;
  const rtl = document.documentElement.dir === "rtl";
  const side = mobile ? 24 : 480;
  return {
    // الهاتف: لوح الإرشاد (البحث + الأقسام) ودخول المنشآت يغطيان نحو 220px من الأعلى
    paddingTopLeft: [rtl || mobile ? 24 : side, mobile ? 220 : 24],
    paddingBottomRight: [rtl ? side : 24, mobile ? 200 : 24],
    maxZoom: 15,
    animate: !reduce,
  };
}

/** يتبع تغيّر نقطة البداية (المدينة/موقعي). أول عرض يحدده MapContainer نفسه */
function ViewController({ center, zoom }: { center: LatLng; zoom: number }) {
  const map = useMap();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    map.setView([center.lat, center.lng], zoom, { animate: !reduce });
  }, [map, center.lat, center.lng, zoom]);
  return null;
}

/** يكبّر على النتائج عند كل نتيجة جديدة (initialKey: النتيجة التي بُنيت عليها الخريطة أصلاً) */
function FitResults({
  facilities,
  origin,
  fitKey,
  initialKey,
}: {
  facilities: FacilitySummary[];
  origin: LatLng;
  fitKey: string | null;
  initialKey: string | null;
}) {
  const map = useMap();
  const last = useRef(initialKey);
  useEffect(() => {
    if (!fitKey || fitKey === last.current || facilities.length === 0) return;
    last.current = fitKey;
    map.fitBounds(resultBounds(facilities, origin), fitOptions());
    // نعيد التكبير فقط عند وصول نتيجة جديدة
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, fitKey]);
  return null;
}

function SelectedPanner({ facility }: { facility: FacilitySummary | undefined }) {
  const map = useMap();
  useEffect(() => {
    if (!facility) return;
    const point: L.LatLngExpression = [facility.lat, facility.lng];
    if (!map.getBounds().pad(-0.2).contains(point)) map.panTo(point);
  }, [map, facility]);
  return null;
}

export default function FacilityMap({
  facilities,
  center,
  zoom,
  userLocation,
  selectedId,
  onSelect,
  fitKey,
  onReady,
}: Props) {
  const { locale } = useI18n();
  const selected = useMemo(() => facilities.find((f) => f.id === selectedId), [facilities, selectedId]);
  const rtl = locale === "ar";
  // تُبنى الخريطة مباشرة على حدود أول نتيجة: تحميل مجموعة بلاطات واحدة بدل مجموعتين
  // (العرض الافتراضي ثم التكبير على النتائج) — نصف حجم البلاطات تقريباً عند أول فتح
  const [initial] = useState(() =>
    fitKey && facilities.length > 0 ? { key: fitKey, bounds: resultBounds(facilities, center), options: fitOptions() } : null,
  );
  const view = initial
    ? { bounds: initial.bounds, boundsOptions: initial.options }
    : { center: [center.lat, center.lng] as L.LatLngTuple, zoom };

  return (
    // Leaflet نفسه يفترض اتجاه LTR
    <div dir="ltr" className="size-full">
      <MapContainer
        {...view}
        className="size-full"
        zoomControl={false}
        attributionControl={false}
        {...LIBYA_MAP_OPTIONS}
      >
        <BaseTiles />
        {onReady && <MapHandle onReady={onReady} />}
        {/* في الجهة المقابلة للوحة العائمة */}
        <AttributionControl position={rtl ? "bottomleft" : "bottomright"} prefix={false} />
        <ViewController center={center} zoom={zoom} />
        <FitResults facilities={facilities} origin={center} fitKey={fitKey} initialKey={initial?.key ?? null} />
        <SelectedPanner facility={selected} />
        {userLocation && (
          <CircleMarker
            center={[userLocation.lat, userLocation.lng]}
            radius={8}
            // «أنت هنا»: أصفر بإطار بلون اللوح (CLAUDE.md §4)
            pathOptions={{ color: "#0E2A30", weight: 3, fillColor: "#F5B800", fillOpacity: 1 }}
          />
        )}
        {facilities.map((f) => (
          <Marker
            key={f.id}
            position={[f.lat, f.lng]}
            icon={markerIcon(f.type, f.id === selectedId)}
            title={pickName(locale, f.name, f.nameEn)}
            alt={pickName(locale, f.name, f.nameEn)}
            keyboard
            zIndexOffset={f.id === selectedId ? 1000 : 0}
            eventHandlers={{ click: () => onSelect(f.id) }}
          />
        ))}
      </MapContainer>
    </div>
  );
}
