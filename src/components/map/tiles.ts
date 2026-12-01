// مزوّد بلاطات الخريطة.
// 1) NEXT_PUBLIC_MAP_TILE_URL إن وُجد (للإنتاج: MapTiler أو Stadia بمفتاح)، و NEXT_PUBLIC_MAP_TILE_URL_DARK للمظهر الداكن.
// 2) على localhost: Stadia «Alidade Smooth» أو «Alidade Smooth Dark» (مجاني للتطوير المحلي دون مفتاح).
// 3) غير ذلك: OSM مع فلتر يهدّئ ألوانه (ويعكسها في المظهر الداكن).

type TileConfig = { url: string; attribution: string; subdomains: string; className: string };

const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

export function getTileConfig(dark = false): TileConfig {
  const custom = (dark && process.env.NEXT_PUBLIC_MAP_TILE_URL_DARK) || process.env.NEXT_PUBLIC_MAP_TILE_URL;
  if (custom) {
    return { url: custom, attribution: process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || OSM_ATTRIBUTION, subdomains: "abc", className: "" };
  }
  const host = typeof window === "undefined" ? "" : window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1") {
    return {
      url: `https://tiles.stadiamaps.com/tiles/${dark ? "alidade_smooth_dark" : "alidade_smooth"}/{z}/{x}/{y}{r}.png`,
      attribution:
        '&copy; <a href="https://stadiamaps.com/">Stadia Maps</a> &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> ' +
        OSM_ATTRIBUTION,
      subdomains: "abc",
      className: "",
    };
  }
  return osmTiles(dark);
}

export const OSM_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

/** البديل الاحتياطي: يعمل من أي مكان ودون مفتاح */
export function osmTiles(dark = false): TileConfig {
  return { url: OSM_URL, attribution: OSM_ATTRIBUTION, subdomains: "abc", className: dark ? "tiles-dark" : "tiles-muted" };
}

/** مركز ليبيا التقريبي، يُستخدم قبل معرفة المدينة */
export const LIBYA_CENTER = { lat: 27.0, lng: 17.3 };

/** حدود ليبيا مع هامش بسيط: لا تتحرك الخريطة خارجها */
export const LIBYA_BOUNDS: [[number, number], [number, number]] = [
  [19.0, 8.8],
  [34.2, 25.8],
];
export const MIN_ZOOM = 5;

/** خيارات مشتركة لكل الخرائط: محصورة على ليبيا */
export const LIBYA_MAP_OPTIONS = {
  maxBounds: LIBYA_BOUNDS,
  maxBoundsViscosity: 1,
  minZoom: MIN_ZOOM,
  maxZoom: 18,
  worldCopyJump: false,
} as const;
