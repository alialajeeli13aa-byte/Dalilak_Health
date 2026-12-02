"use client";

import "leaflet/dist/leaflet.css";
import { MapContainer, Marker } from "react-leaflet";
import type { FacilityType } from "@/lib/strings";
import { facilityPinIcon } from "./pins";
import { BaseTiles } from "./base-tiles";
import { FreshMap } from "./fresh-map";
import { LIBYA_MAP_OPTIONS } from "./tiles";

/** خريطة صغيرة ثابتة في صفحة المنشأة */
export default function MiniMap({ lat, lng, type, name }: { lat: number; lng: number; type: FacilityType; name: string }) {
  const icon = facilityPinIcon(type, 44);
  return (
    <div dir="ltr" className="size-full">
      <FreshMap>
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
      </FreshMap>
    </div>
  );
}
