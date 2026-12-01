"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, useMap, useMapEvents } from "react-leaflet";
import type { FacilityType } from "@/lib/strings";
import { typeSvg } from "@/components/facility/type-shapes";
import { BaseTiles } from "./base-tiles";
import { LIBYA_MAP_OPTIONS } from "./tiles";

type Props = {
  lat: number;
  lng: number;
  type: FacilityType;
  onChange: (pos: { lat: number; lng: number }) => void;
};

function ClickHandler({ onChange }: Pick<Props, "onChange">) {
  useMapEvents({ click: (e) => onChange({ lat: round(e.latlng.lat), lng: round(e.latlng.lng) }) });
  return null;
}

function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    if (!map.getBounds().contains([lat, lng])) map.setView([lat, lng]);
  }, [map, lat, lng]);
  return null;
}

const round = (n: number) => Math.round(n * 1e6) / 1e6;

/** اضغط على الخريطة أو اسحب العلامة لتحديد موقع المنشأة */
export default function LocationPicker({ lat, lng, type, onChange }: Props) {
  const icon = L.divIcon({ html: typeSvg(type, 40, { selected: true }), className: "dalilak-marker", iconSize: [40, 40], iconAnchor: [20, 20] });
  return (
    <div dir="ltr" className="size-full">
      <MapContainer center={[lat, lng]} zoom={15} className="size-full" {...LIBYA_MAP_OPTIONS}>
        <BaseTiles />
        <ClickHandler onChange={onChange} />
        <Recenter lat={lat} lng={lng} />
        <Marker
          position={[lat, lng]}
          icon={icon}
          draggable
          eventHandlers={{
            dragend: (e) => {
              const p = (e.target as L.Marker).getLatLng();
              onChange({ lat: round(p.lat), lng: round(p.lng) });
            },
          }}
        />
      </MapContainer>
    </div>
  );
}
