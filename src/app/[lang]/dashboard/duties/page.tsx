import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { getDictionary, localeFrom } from "@/i18n";
import { PageHeader } from "@/components/dashboard/form-parts";
import { getDashboardContext } from "@/lib/dashboard";
import { getStore } from "@/lib/data/store";
import { tripoliDate } from "@/lib/hours";
import { DutiesManager } from "./duties-manager";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/duties">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).dashboard.duties.title };
}

export default async function DutiesPage() {
  const [{ t }, { facility, now }] = await Promise.all([getI18n(), getDashboardContext("/dashboard/duties")]);
  const D = t.dashboard.duties;

  if (facility.type !== "pharmacy") {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title={D.title} />
        <p className="rounded-card border border-line bg-surface shadow-card p-6 text-ink-muted">{D.notPharmacy}</p>
      </div>
    );
  }

  const time = now.getTime();
  const duties = getStore()
    .duties.filter((d) => d.facilityId === facility.id && Date.parse(d.endsAt) > time)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map((d) => ({ id: d.id, startsAt: d.startsAt, endsAt: d.endsAt }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={D.title} description={D.description} />
      <DutiesManager duties={duties} today={tripoliDate(now)} />
    </div>
  );
}
