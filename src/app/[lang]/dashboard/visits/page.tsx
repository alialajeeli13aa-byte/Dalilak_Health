import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { getDictionary, localeFrom, pickName } from "@/i18n";
import { PageHeader } from "@/components/dashboard/form-parts";
import { LockedFeature } from "@/components/dashboard/locked-feature";
import { getDashboardContext } from "@/lib/dashboard";
import { getStore } from "@/lib/data/store";
import { tripoliDate } from "@/lib/hours";
import { upgradeTarget } from "@/lib/plans";
import { VisitsManager, type VisitRow } from "./visits-manager";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/visits">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).dashboard.visits.title };
}

export default async function VisitsPage() {
  const [{ t, locale }, { facility, plan, now }] = await Promise.all([getI18n(), getDashboardContext("/dashboard/visits")]);
  const V = t.dashboard.visits;
  const store = getStore();

  if (!plan.features.doctors) {
    const target = upgradeTarget("doctors", store.plans);
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title={V.title} />
        <LockedFeature feature={t.dashboard.locked.features.visits} planName={target && pickName(locale, target.name, target.nameEn)} />
      </div>
    );
  }

  const today = tripoliDate(now);
  const specialtyName = (id: string) => {
    const s = store.specialties.find((x) => x.id === id);
    return s ? pickName(locale, s.name, s.nameEn) : "";
  };
  const visits: VisitRow[] = store.visits
    .filter((v) => v.facilityId === facility.id)
    .sort((a, b) => b.startsOn.localeCompare(a.startsOn))
    .flatMap((v) => {
      const d = store.doctors.find((x) => x.id === v.doctorId);
      if (!d) return [];
      return [
        {
          id: v.id,
          doctorId: d.id,
          doctorName: pickName(locale, d.fullName, d.fullNameEn),
          specialty: specialtyName(d.specialtyId),
          startsOn: v.startsOn,
          endsOn: v.endsOn,
          visitingFrom: v.visitingFrom ?? "",
          note: v.note ?? "",
          past: v.endsOn < today,
        },
      ];
    });

  // الأطباء المرتبطون بالمنشأة (إن كان الزائر قد جاء سابقاً ومسجّلاً لديك)
  const linkedIds = new Set(
    [...store.affiliations.filter((a) => a.facilityId === facility.id).map((a) => a.doctorId), ...visits.map((v) => v.doctorId)],
  );
  const knownDoctors = store.doctors
    .filter((d) => linkedIds.has(d.id))
    .map((d) => ({
      id: d.id,
      label: `${t.common.doctorPrefix} ${pickName(locale, d.fullName, d.fullNameEn)} — ${specialtyName(d.specialtyId)}`,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, locale));
  const specialties = store.specialties
    .map((s) => ({ ...s, name: pickName(locale, s.name, s.nameEn) }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={V.title} description={V.description} />
      <VisitsManager visits={visits} knownDoctors={knownDoctors} specialties={specialties} today={today} />
    </div>
  );
}
