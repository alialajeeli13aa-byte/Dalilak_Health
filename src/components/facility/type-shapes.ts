import type { FacilityType } from "@/lib/strings";

// كل نوع له لون وشكل مختلف (اللون وحده ما يكفيش لضعاف تمييز الألوان).
// viewBox 0 0 32 32. نفس الأشكال تُستخدم في الخريطة وفي الواجهة.

export const TYPE_COLORS: Record<FacilityType, string> = {
  hospital: "#2563EB",
  clinic: "#0F766E",
  lab: "#7C3AED",
  ambulance: "#DC2626",
  specialized_center: "#B45309",
  pharmacy: "#047857",
};

const OUTLINES: Record<FacilityType, string> = {
  // مربع: مستشفى
  hospital: '<rect x="3" y="3" width="26" height="26" rx="6"/>',
  // دائرة: عيادة
  clinic: '<circle cx="16" cy="16" r="13"/>',
  // معيّن: مختبر
  lab: '<path d="M16 1.5 30.5 16 16 30.5 1.5 16Z" stroke-linejoin="round"/>',
  // درع: إسعاف
  ambulance: '<path d="M16 2 28 6.5V15c0 7.5-5.2 12.8-12 15C9.2 27.8 4 22.5 4 15V6.5Z" stroke-linejoin="round"/>',
  // سداسي: مركز تخصصي
  specialized_center: '<path d="M16 2 28.5 9v14L16 30 3.5 23V9Z" stroke-linejoin="round"/>',
  // كبسولة: صيدلية
  pharmacy: '<rect x="1.5" y="7" width="29" height="18" rx="9"/>',
};

const GLYPHS: Record<FacilityType, string> = {
  hospital: '<path d="M13.5 9h5v4.5H23v5h-4.5V23h-5v-4.5H9v-5h4.5Z"/>',
  clinic: '<path d="M14.5 10h3v4.5H22v3h-4.5V22h-3v-4.5H10v-3h4.5Z"/>',
  lab: '<path d="M13.5 9h5v1.5h-1v4l4 6.5a1.6 1.6 0 0 1-1.4 2.5h-8.2a1.6 1.6 0 0 1-1.4-2.5l4-6.5v-4h-1Z"/>',
  ambulance:
    '<path d="M14.6 8.5h2.8v4.6l4-2.3 1.4 2.4-4 2.3 4 2.3-1.4 2.4-4-2.3v4.6h-2.8v-4.6l-4 2.3-1.4-2.4 4-2.3-4-2.3 1.4-2.4 4 2.3Z"/>',
  specialized_center: '<path d="m16 8.5 2.2 4.6 5 .6-3.7 3.4 1 5-4.5-2.5-4.5 2.5 1-5-3.7-3.4 5-.6Z"/>',
  pharmacy: '<path d="M14.6 10.5h2.8v4.1h4.1v2.8h-4.1v4.1h-2.8v-4.1h-4.1v-2.8h4.1Z"/>',
};

/** الشكل أبيض والرمز بلون القسم: للبلاطات الممتلئة بلون القسم (الشكل يبقى ظاهراً لضعاف تمييز الألوان) */
export function typeShapeInverseMarkup(type: FacilityType): string {
  return `<g fill="#FFFFFF">${OUTLINES[type]}</g><g fill="${TYPE_COLORS[type]}">${GLYPHS[type]}</g>`;
}

export function typeShapeMarkup(type: FacilityType): string {
  return `<g fill="${TYPE_COLORS[type]}">${OUTLINES[type]}</g><g fill="#FFFFFF">${GLYPHS[type]}</g>`;
}

// دبوس الخريطة = علامة الشعار نفسها (لوح الإرشاد المدبّب)، وفيه أيقونة القسم بلونها وشكلها.
// viewBox 0 0 96 96، والطرف (نقطة الموقع) عند (48، 92).
const PIN_PLATE = "M14 4H82Q92 4 92 14V58L48 92 4 58V14Q4 4 14 4Z";

/** SVG كامل كنص للدبوس (L.divIcon). المختار بإطار أصفر: المعنى نفسه في كل الواجهة («هنا») */
export function pinSvg(type: FacilityType, size: number, opts: { selected?: boolean } = {}): string {
  const ring = opts.selected ? "#F5B800" : "#FFFFFF";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 96 96" aria-hidden="true"><path d="${PIN_PLATE}" fill="#0E2A30" stroke="${ring}" stroke-width="${opts.selected ? 8 : 5}" stroke-linejoin="round"/><g transform="translate(28 12) scale(1.25)">${typeShapeMarkup(type)}</g></svg>`;
}
