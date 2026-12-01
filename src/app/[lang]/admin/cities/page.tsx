import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { getDictionary, localeFrom, pickName } from "@/i18n";
import { PageHeader } from "@/components/dashboard/form-parts";
import { requireSuperAdmin } from "@/lib/auth";
import { getStore } from "@/lib/data/store";
import { deleteCityAction, saveCityAction } from "@/actions/admin";
import { CatalogManager } from "../catalog-manager";

export async function generateMetadata({ params }: PageProps<"/[lang]/admin/cities">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).admin.catalog.citiesTitle };
}

export default async function AdminCities() {
  await requireSuperAdmin();
  const { t, locale } = await getI18n();
  const C = t.admin.catalog;
  const items = [...getStore().cities].sort((a, b) =>
    pickName(locale, a.name, a.nameEn).localeCompare(pickName(locale, b.name, b.nameEn), locale),
  );
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={C.citiesTitle} description={C.citiesDescription} />
      <CatalogManager items={items} noun={C.cityNoun} withCoordinates save={saveCityAction} remove={deleteCityAction} />
    </div>
  );
}
