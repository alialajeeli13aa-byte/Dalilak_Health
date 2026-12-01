import type { FacilityDetails } from "@/types/domain";
import type { FacilityType } from "@/lib/strings";
import { normalizePhone } from "@/lib/arabic";
import { facilityPath, siteUrl } from "@/lib/links";

const SCHEMA_TYPE: Record<FacilityType, string> = {
  hospital: "Hospital",
  clinic: "MedicalClinic",
  lab: "DiagnosticLab",
  ambulance: "MedicalOrganization",
  specialized_center: "MedicalClinic",
  pharmacy: "Pharmacy",
};

const SCHEMA_DAYS = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

function intlPhone(phone: string): string {
  const local = normalizePhone(phone);
  return local ? `+218${local.slice(1)}` : phone;
}

export function facilityJsonLd(f: FacilityDetails): Record<string, unknown> {
  const url = `${siteUrl()}${facilityPath(f.slug)}`;
  const openingHoursSpecification = f.is24_7
    ? [{ "@type": "OpeningHoursSpecification", dayOfWeek: SCHEMA_DAYS, opens: "00:00", closes: "23:59" }]
    : f.hours
        .filter((p) => !p.isClosed)
        .map((p) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: SCHEMA_DAYS[p.day], opens: p.opensAt, closes: p.closesAt }));

  return {
    "@context": "https://schema.org",
    "@type": SCHEMA_TYPE[f.type],
    "@id": url,
    url,
    name: f.name,
    description: f.description ?? undefined,
    telephone: f.phones.map(intlPhone),
    email: f.email ?? undefined,
    image: f.coverImage && !f.coverImage.startsWith("data:") ? f.coverImage : undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: f.address,
      addressLocality: f.city.name,
      addressCountry: "LY",
    },
    geo: { "@type": "GeoCoordinates", latitude: f.lat, longitude: f.lng },
    openingHoursSpecification,
    availableService: f.services.map((s) => ({ "@type": "MedicalProcedure", name: s.name })),
    ...(f.doctors?.length
      ? {
          employee: f.doctors.map((d) => ({
            "@type": "Physician",
            name: d.fullName,
            medicalSpecialty: d.specialty.name,
          })),
        }
      : {}),
  };
}

/** JSON آمن داخل <script> */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
