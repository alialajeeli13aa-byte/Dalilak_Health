import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { getDictionary, localeFrom, pickName } from "@/i18n";
import { PageHeader } from "@/components/dashboard/form-parts";
import { getDashboardContext } from "@/lib/dashboard";
import { getCities } from "@/lib/data/public";
import { ProfileForm } from "./profile-form";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/profile">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).dashboard.profile.title };
}

export default async function ProfilePage() {
  const [{ t, locale }, { facility }, cities] = await Promise.all([
    getI18n(),
    getDashboardContext("/dashboard/profile"),
    getCities(),
  ]);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t.dashboard.profile.title} description={t.dashboard.profile.description} />
      <ProfileForm
        cities={cities.map((c) => ({ ...c, name: pickName(locale, c.name, c.nameEn) }))}
        initial={{
          name: facility.name,
          nameEn: facility.nameEn ?? "",
          type: facility.type,
          cityId: facility.cityId,
          address: facility.address,
          lat: facility.lat,
          lng: facility.lng,
          phones: facility.phones.map((value) => ({ value })),
          whatsapp: facility.whatsapp ?? "",
          email: facility.email ?? "",
          description: facility.description ?? "",
        }}
        logo={facility.logo}
        coverImage={facility.coverImage}
      />
    </div>
  );
}
