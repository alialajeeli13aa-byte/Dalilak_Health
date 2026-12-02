import L from "leaflet";
import type { FacilityType } from "@/lib/strings";
import { pinSvg } from "@/components/facility/type-shapes";

const cache = new Map<string, L.DivIcon>();

/** دبوس منشأة: الطرف السفلي هو نقطة الموقع */
export function facilityPinIcon(type: FacilityType, size: number, selected = false): L.DivIcon {
  const key = `${type}:${size}:${selected}`;
  let icon = cache.get(key);
  if (!icon) {
    icon = L.divIcon({
      html: pinSvg(type, size, { selected }),
      className: "dalilak-marker",
      iconSize: [size, size],
      iconAnchor: [size / 2, Math.round(size * 0.96)],
    });
    cache.set(key, icon);
  }
  return icon;
}

let userIcon: L.DivIcon | null = null;

/** «أنت هنا»: مربع أصفر بإطار بلون اللوح، كالمربع في الشعار (CLAUDE.md §4) */
export function userLocationIcon(): L.DivIcon {
  userIcon ??= L.divIcon({
    html: '<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><rect x="1" y="1" width="34" height="34" rx="8" fill="#F5B800" fill-opacity=".28"/><rect x="9" y="9" width="18" height="18" rx="3" fill="#F5B800" stroke="#0E2A30" stroke-width="3"/></svg>',
    className: "dalilak-marker dalilak-here",
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
  return userIcon;
}
