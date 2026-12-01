import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { getDictionary, localeFrom, pickName } from "@/i18n";
import { PageHeader } from "@/components/dashboard/form-parts";
import { requireSuperAdmin } from "@/lib/auth";
import { getStore } from "@/lib/data/store";
import { deleteCatalogItemAction, saveCatalogItemAction } from "@/actions/admin";
import { CatalogManager } from "../catalog-manager";

export async function generateMetadata({ params }: PageProps<"/[lang]/admin/services">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).admin.catalog.servicesTitle };
}

export default async function AdminServices() {
  await requireSuperAdmin();
  const { t, locale } = await getI18n();
  const C = t.admin.catalog;
  const items = [...getStore().services].sort((a, b) =>
    pickName(locale, a.name, a.nameEn).localeCompare(pickName(locale, b.name, b.nameEn), locale),
  );
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={C.servicesTitle} description={C.servicesDescription} />
      <CatalogManager
        items={items}
        noun={C.serviceNoun}
        save={saveCatalogItemAction.bind(null, "services")}
        remove={deleteCatalogItemAction.bind(null, "services")}
      />
    </div>
  );
}
