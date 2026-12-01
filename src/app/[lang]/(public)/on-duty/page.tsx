import type { Metadata } from "next";
import { Moon } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { alternatesFor, getDictionary, localeFrom, pickName } from "@/i18n";
import { PageIntro } from "@/components/layout/page-intro";
import { PublicShell } from "@/components/layout/public-shell";
import { getCities, getPharmaciesWithDuties } from "@/lib/data/public";
import { DutyBoard } from "./duty-board";

export async function generateMetadata({ params }: PageProps<"/[lang]/on-duty">): Promise<Metadata> {
  const locale = localeFrom((await params).lang);
  const t = getDictionary(locale);
  return {
    title: t.onDutyPage.title,
    description: t.onDutyPage.metaDescription,
    alternates: alternatesFor(locale, "/on-duty"),
  };
}

export default async function OnDutyPage() {
  const [{ t, locale }, cities] = await Promise.all([getI18n(), getCities()]);
  const byCity = (
    await Promise.all(cities.map(async (c) => ({ city: c, pharmacies: await getPharmaciesWithDuties(c.id) })))
  ).filter((x) => x.pharmacies.length > 0);

  return (
    <PublicShell>
      <div className="flex flex-col gap-6">
        <PageIntro icon={<Moon aria-hidden className="size-4" />} eyebrow={t.onDutyPage.eyebrow} title={t.onDutyPage.title} intro={t.onDutyPage.intro} />
        <DutyBoard
          cities={byCity.map(({ city, pharmacies }) => ({ slug: city.slug, name: pickName(locale, city.name, city.nameEn), pharmacies }))}
        />
      </div>
    </PublicShell>
  );
}

