import { toWesternDigits } from "@/lib/arabic";

/** حدود ليبيا التقريبية (نفس حدود التحقق في validation.ts) */
export const LIBYA_LAT = { min: 19, max: 34 };
export const LIBYA_LNG = { min: 9, max: 26 };

export function insideLibya(lat: number, lng: number): boolean {
  return lat >= LIBYA_LAT.min && lat <= LIBYA_LAT.max && lng >= LIBYA_LNG.min && lng <= LIBYA_LNG.max;
}

export const roundCoord = (n: number) => Math.round(n * 1e6) / 1e6;

/** أرقام عربية وفاصلة عشرية عربية (٫) → أرقام غربية ونقطة */
export function normalizeNumberText(text: string): string {
  return toWesternDigits(text).replace(/٫/g, ".");
}

/** رقم من خانة إدخال، يقبل الأرقام العربية والفاصلة كعلامة عشرية */
export function parseNumberInput(text: string): number {
  const t = normalizeNumberText(text).trim().replace(",", ".");
  return t === "" ? Number.NaN : Number(t);
}

function safeDecode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/**
 * يطلّع الإحداثيات من نص ملصوق:
 * "32.8872, 13.1913" أو رابط Google Maps (…/@32.88,13.19,15z أو ?q=32.88,13.19 أو !3d32.88!4d13.19).
 */
export function parseCoordinates(input: string): { lat: number; lng: number } | null {
  const text = normalizeNumberText(safeDecode(input.trim())).replace(/،/g, ",");

  const patterns = [
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/, // داخل روابط الأماكن (الأدق)
    /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/, // …/@lat,lng,zoom
    /[?&](?:q|query|ll|destination|center)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /^\s*(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)\s*$/, // "lat, lng"
  ];

  for (const re of patterns) {
    const m = text.match(re);
    if (!m) continue;
    const lat = Number(m[1]);
    const lng = Number(m[2]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    // لو المستخدم كتبهم بالعكس (خط الطول أولاً) نصلّحوها
    if (!insideLibya(lat, lng) && insideLibya(lng, lat)) return { lat: roundCoord(lng), lng: roundCoord(lat) };
    return { lat: roundCoord(lat), lng: roundCoord(lng) };
  }
  return null;
}
