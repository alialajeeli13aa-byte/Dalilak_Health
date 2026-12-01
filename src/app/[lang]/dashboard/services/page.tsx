import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { getDictionary, localeFrom, pickName } from "@/i18n";
import { PageHeader } from "@/components/dashboard/form-parts";
import { getDashboardContext } from "@/lib/dashboard";
import { getStore } from "@/lib/data/store";
import { ServicesForm } from "./services-form";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/services">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).dashboard.services.title };
}

export default async function ServicesPage() {
  const [{ t, locale }, { facility }] = await Promise.all([getI18n(), getDashboardContext("/dashboard/services")]);
  const store = getStore();
  const selected = store.facilityServices.filter((x) => x.facilityId === facility.id).map((x) => x.serviceId);
  const services = store.services
    .map((s) => ({ ...s, name: pickName(locale, s.name, s.nameEn) }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t.dashboard.services.title} description={t.dashboard.services.description} />
      <ServicesForm services={services} initial={selected} />
    </div>
  );
}
