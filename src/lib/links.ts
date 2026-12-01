import { normalizePhone } from "@/lib/arabic";

/** يفتح تطبيق الخرائط في هاتف المستخدم مباشرة */
export function directionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function whatsappUrl(phone: string): string {
  const local = normalizePhone(phone);
  return `https://wa.me/${local ? `218${local.slice(1)}` : phone.replace(/\D/g, "")}`;
}

export function facilityPath(slug: string): string {
  return `/f/${slug}`;
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

