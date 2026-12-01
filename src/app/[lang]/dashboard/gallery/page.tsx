import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { fmt, getDictionary, localeFrom, pickName } from "@/i18n";
import { PageHeader } from "@/components/dashboard/form-parts";
import { LockedFeature } from "@/components/dashboard/locked-feature";
import { getDashboardContext } from "@/lib/dashboard";
import { getStore } from "@/lib/data/store";
import { upgradeTarget } from "@/lib/plans";
import { GalleryManager } from "./gallery-manager";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/gallery">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).dashboard.gallery.title };
}

export default async function GalleryPage() {
  const [{ t, locale }, { facility, plan }] = await Promise.all([getI18n(), getDashboardContext("/dashboard/gallery")]);
  const G = t.dashboard.gallery;
  const store = getStore();
  const photos = store.photos
    .filter((p) => p.facilityId === facility.id)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((p) => ({ id: p.id, url: p.url }));

  if (!plan.features.gallery) {
    const target = upgradeTarget("gallery", store.plans);
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title={G.title} />
        <LockedFeature feature={t.dashboard.locked.features.gallery} planName={target && pickName(locale, target.name, target.nameEn)} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={G.title} description={fmt(G.description, { count: photos.length, max: plan.features.max_photos })} />
      <GalleryManager photos={photos} max={plan.features.max_photos} />
    </div>
  );
}
