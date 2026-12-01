"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, Marker } from "react-leaflet";
import type { FacilityType } from "@/lib/strings";
import { typeSvg } from "@/components/facility/type-shapes";
import { BaseTiles } from "./base-tiles";
import { LIBYA_MAP_OPTIONS } from "./tiles";

/** خريطة صغيرة ثابتة في صفحة المنشأة */
export default function MiniMap({ lat, lng, type, name }: { lat: number; lng: number; type: FacilityType; name: string }) {
  const icon = L.divIcon({ html: typeSvg(type, 36), className: "dalilak-marker", iconSize: [36, 36], iconAnchor: [18, 18] });
  return (
    <div dir="ltr" className="size-full">
      <MapContainer
        center={[lat, lng]}
        zoom={15}
        className="size-full"
        zoomControl={false}
        dragging={false}
        {...LIBYA_MAP_OPTIONS}
        scrollWheelZoom={false}
        doubleClickZoom={false}
        touchZoom={false}
        keyboard={false}
      >
        <BaseTiles />
        <Marker position={[lat, lng]} icon={icon} title={name} alt={name} interactive={false} />
      </MapContainer>
    </div>
  );
}
