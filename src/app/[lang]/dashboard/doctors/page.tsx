import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { fmt, getDictionary, localeFrom, pickName, plural } from "@/i18n";
import { PageHeader } from "@/components/dashboard/form-parts";
import { LockedFeature } from "@/components/dashboard/locked-feature";
import { getDashboardContext } from "@/lib/dashboard";
import { getStore } from "@/lib/data/store";
import { upgradeTarget } from "@/lib/plans";
import { DoctorsManager, type DoctorRow } from "./doctors-manager";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/doctors">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).dashboard.doctors.title };
}

export default async function DoctorsPage() {
  const [{ t, locale }, { facility, plan, user }] = await Promise.all([getI18n(), getDashboardContext("/dashboard/doctors")]);
  const D = t.dashboard.doctors;
  const store = getStore();
  const mine = store.affiliations.filter((a) => a.facilityId === facility.id);

  if (!plan.features.doctors) {
    const target = upgradeTarget("doctors", store.plans);
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title={D.title} />
        <LockedFeature feature={t.dashboard.locked.features.doctors} planName={target && pickName(locale, target.name, target.nameEn)} />
        {mine.length > 0 && <p className="text-ink-muted">{plural(locale, mine.length, t.dashboard.locked.hiddenDoctors)}</p>}
      </div>
    );
  }

  const doctors: DoctorRow[] = mine
    .flatMap((a) => {
      const d = store.doctors.find((x) => x.id === a.doctorId);
      if (!d) return [];
      return [
        {
          id: d.id,
          slug: d.slug,
          fullName: d.fullName,
          fullNameEn: d.fullNameEn ?? "",
          specialtyId: d.specialtyId,
          title: d.title ?? "",
          bio: d.bio ?? "",
          isActive: a.isActive,
          photo: d.photo,
          canEditProfile: user.isSuperAdmin || d.ownerFacilityId === facility.id,
          otherPlaces: store.affiliations
            .filter((x) => x.doctorId === d.id && x.facilityId !== facility.id)
            .map((x) => store.facilities.find((f) => f.id === x.facilityId))
            .map((f) => (f ? pickName(locale, f.name, f.nameEn) : "")),
          schedules: store.doctorSchedules
            .filter((s) => s.doctorId === d.id && s.facilityId === facility.id)
            .sort((x, y) => x.day - y.day || x.startsAt.localeCompare(y.startsAt))
            .map((s) => ({ day: s.day, startsAt: s.startsAt, endsAt: s.endsAt, note: s.note ?? "" })),
        },
      ];
    })
    .sort((a, b) => a.fullName.localeCompare(b.fullName, "ar"));

  const specialties = store.specialties
    .map((s) => ({ ...s, name: pickName(locale, s.name, s.nameEn) }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={D.title}
        description={fmt(D.description, {
          count: doctors.length,
          max: plan.features.max_doctors,
          plan: pickName(locale, plan.name, plan.nameEn),
        })}
      />
      <DoctorsManager doctors={doctors} specialties={specialties} canAdd={doctors.length < plan.features.max_doctors} />
    </div>
  );
}
