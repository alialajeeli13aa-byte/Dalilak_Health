import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Map } from "lucide-react";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { alternatesFor, fmt, getDictionary, localeFrom, pickName } from "@/i18n";
import { Button } from "@/components/ui/button";
import { FacilityCard, FacilityCardSkeleton } from "@/components/facility/facility-card";
import { TypeBadgeIcon } from "@/components/facility/type-icon";
import { PublicShell } from "@/components/layout/public-shell";
import { getCities, getCityBySlug, getFacilitiesInCity } from "@/lib/data/public";
import { ACTIVE_FACILITY_TYPES, FACILITY_TYPE_URL, facilityTypeFromUrl } from "@/lib/strings";

// صفحات SEO: «المختبرات في طرابلس» — /tripoli/labs

export async function generateStaticParams() {
  const cities = await getCities();
  return cities.flatMap((c) => ACTIVE_FACILITY_TYPES.map((t) => ({ city: c.slug, type: FACILITY_TYPE_URL[t] })));
}

async function resolve(params: PageProps<"/[lang]/[city]/[type]">["params"]) {
  const { city: citySlug, type: typeSlug } = await params;
  const type = facilityTypeFromUrl(typeSlug);
  const city = await getCityBySlug(citySlug);
  if (!type || !ACTIVE_FACILITY_TYPES.includes(type) || !city) return null;
  return { city, type };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[city]/[type]">): Promise<Metadata> {
  const locale = localeFrom((await params).lang);
  const t = getDictionary(locale);
  const r = await resolve(params);
  if (!r) return { title: t.cityType.notFound };
  const vars = { plural: t.typesPlural[r.type], city: pickName(locale, r.city.name, r.city.nameEn) };
  return {
    title: fmt(t.cityType.title, vars),
    description: fmt(t.cityType.metaDescription, vars),
    alternates: alternatesFor(locale, `/${r.city.slug}/${FACILITY_TYPE_URL[r.type]}`),
  };
}

export default function CityTypePage(props: PageProps<"/[lang]/[city]/[type]">) {
  return (
    <PublicShell>
      <Suspense
        fallback={
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
            {Array.from({ length: 4 }, (_, i) => (
              <FacilityCardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <Content params={props.params} />
      </Suspense>
    </PublicShell>
  );
}

async function Content({ params }: Pick<PageProps<"/[lang]/[city]/[type]">, "params">) {
  const r = await resolve(params);
  if (!r) notFound();
  const { city, type } = r;
  const [{ t, locale }, facilities, cities] = await Promise.all([getI18n(), getFacilitiesInCity(city.id, type), getCities()]);
  const plural = t.typesPlural[type];
  const cityName = pickName(locale, city.name, city.nameEn);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 rounded-card border border-line bg-surface shadow-card p-5 sm:flex-row sm:items-center md:p-7">
        <TypeBadgeIcon type={type} size="lg" />
        <div className="flex flex-1 flex-col gap-1">
          <h1 className="text-2xl font-bold md:text-[2.25rem] md:leading-tight">{fmt(t.cityType.title, { plural, city: cityName })}</h1>
          <p className="text-ink-muted">{fmt(t.cityType.metaDescription, { plural, city: cityName })}</p>
        </div>
        <Button asChild variant="outline" className="self-start sm:self-center">
          <Link href={`/?city=${city.slug}&type=${type}`}>
            <Map aria-hidden />
            {t.cityType.showOnMap}
          </Link>
        </Button>
      </header>

      {facilities.length === 0 ? (
        <p className="rounded-card border border-dashed border-line bg-surface p-5">
          {fmt(t.cityType.none, { plural, city: cityName })}
        </p>
      ) : (
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
          {facilities.map((f) => (
            <li key={f.id}>
              <FacilityCard facility={f} headingLevel="h2" />
            </li>
          ))}
        </ul>
      )}

      <nav aria-labelledby="other-cities" className="flex flex-col gap-3 border-t border-line pt-6">
        <h2 id="other-cities" className="text-lg font-semibold">
          {fmt(t.cityType.otherCities, { plural })}
        </h2>
        <ul className="flex flex-wrap gap-2">
          {cities
            .filter((c) => c.id !== city.id)
            .map((c) => (
              <li key={c.id}>
                <Link
                  href={`/${c.slug}/${FACILITY_TYPE_URL[type]}`}
                  className="inline-flex h-10 items-center rounded-full border border-line bg-surface px-4 text-sm hover:bg-muted"
                >
                  {pickName(locale, c.name, c.nameEn)}
                </Link>
              </li>
            ))}
        </ul>
      </nav>
    </div>
  );
}
