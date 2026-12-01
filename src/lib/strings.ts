// إعدادات ثابتة غير نصية (أنواع المنشآت، الروابط). كل نصوص الواجهة في src/i18n/dictionaries.

import type { ReportKind } from "@/types/domain";

export const FACILITY_TYPES = [
  "hospital",
  "clinic",
  "lab",
  "ambulance",
  "specialized_center",
  "pharmacy",
] as const;

export type FacilityType = (typeof FACILITY_TYPES)[number];

/** أنواع لم تُفعّل بعد: تظهر في الفلاتر معطّلة مع شارة "قريباً" */
export const COMING_SOON_TYPES: readonly FacilityType[] = [];

export const ACTIVE_FACILITY_TYPES = FACILITY_TYPES.filter((t) => !COMING_SOON_TYPES.includes(t));

export type OpenStatus = "open" | "closing" | "closed";

/** المقطع في الرابط: /tripoli/labs */
export const FACILITY_TYPE_URL: Record<FacilityType, string> = {
  hospital: "hospitals",
  clinic: "clinics",
  lab: "labs",
  ambulance: "ambulance",
  specialized_center: "specialized-centers",
  pharmacy: "pharmacies",
};

export function facilityTypeFromUrl(segment: string): FacilityType | null {
  const entry = Object.entries(FACILITY_TYPE_URL).find(([, v]) => v === segment);
  return entry ? (entry[0] as FacilityType) : null;
}

export const REPORT_KINDS: readonly ReportKind[] = [
  "phone_unreachable",
  "closed_permanently",
  "wrong_hours",
  "wrong_location",
  "wrong_info",
];

/** روابط الأقسام الرئيسية (النص من القاموس: nav.*) */
export const NAV_LINKS = [
  { href: "/", key: "map" },
  { href: "/on-duty", key: "onDuty" },
  { href: "/visiting", key: "visiting" },
  { href: "/emergency", key: "emergency" },
] as const;
