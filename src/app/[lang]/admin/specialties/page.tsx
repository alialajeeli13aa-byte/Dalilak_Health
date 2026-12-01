import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { getDictionary, localeFrom, pickName } from "@/i18n";
import { PageHeader } from "@/components/dashboard/form-parts";
import { requireSuperAdmin } from "@/lib/auth";
import { getStore } from "@/lib/data/store";
import { deleteCatalogItemAction, saveCatalogItemAction } from "@/actions/admin";
import { CatalogManager } from "../catalog-manager";

export async function generateMetadata({ params }: PageProps<"/[lang]/admin/specialties">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).admin.catalog.specialtiesTitle };
}

export default async function AdminSpecialties() {
  await requireSuperAdmin();
  const { t, locale } = await getI18n();
  const C = t.admin.catalog;
  const items = [...getStore().specialties].sort((a, b) =>
    pickName(locale, a.name, a.nameEn).localeCompare(pickName(locale, b.name, b.nameEn), locale),
  );
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={C.specialtiesTitle} description={C.specialtiesDescription} />
      <CatalogManager
        items={items}
        noun={C.specialtyNoun}
        save={saveCatalogItemAction.bind(null, "specialties")}
        remove={deleteCatalogItemAction.bind(null, "specialties")}
      />
    </div>
  );
}
