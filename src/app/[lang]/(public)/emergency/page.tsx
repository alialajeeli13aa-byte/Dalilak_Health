import type { Metadata } from "next";
import { ChevronLeft, Moon, Phone } from "lucide-react";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { alternatesFor, getDictionary, localeFrom, pickName } from "@/i18n";
import { FacilityCard } from "@/components/facility/facility-card";
import { PublicShell } from "@/components/layout/public-shell";
import { getCities, getFacilitiesInCity } from "@/lib/data/public";
import { EMERGENCY_NUMBERS, EMERGENCY_NUMBERS_VERIFIED } from "@/lib/emergency";

export async function generateMetadata({ params }: PageProps<"/[lang]/emergency">): Promise<Metadata> {
  const locale = localeFrom((await params).lang);
  const t = getDictionary(locale);
  return {
    title: t.emergencyPage.metaTitle,
    description: t.emergencyPage.metaDescription,
    alternates: alternatesFor(locale, "/emergency"),
  };
}

export default async function EmergencyPage() {
  const [{ t, locale }, cities] = await Promise.all([getI18n(), getCities()]);
  const byCity = await Promise.all(cities.map(async (c) => ({ city: c, list: await getFacilitiesInCity(c.id, "ambulance") })));
  const P = t.emergencyPage;

  return (
    <PublicShell>
      <div className="flex flex-col gap-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold md:text-[2.25rem] md:leading-tight">{P.title}</h1>
          <p className="text-ink-muted">{P.tapToCall}</p>
        </header>

        {!EMERGENCY_NUMBERS_VERIFIED && (
          <p role="note" className="rounded-card border border-closing/40 bg-closing/10 p-3 text-sm text-closing-text">
            {P.unverified}
          </p>
        )}

        <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
          {EMERGENCY_NUMBERS.map((n) => (
            <li key={n.number}>
              <a
                href={`tel:${n.number}`}
                className="flex min-h-24 items-center gap-4 rounded-card bg-emergency p-5 text-emergency-ink transition-opacity hover:opacity-90"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white/15">
                  <Phone aria-hidden className="size-6" />
                </span>
                <span className="flex flex-col">
                  <span className="text-[2.25rem] leading-none font-bold" dir="ltr">
                    {n.number}
                  </span>
                  <span className="mt-1 font-semibold">
                    {P[n.key]} · {P[`${n.key}Desc`]}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <Link
          href="/on-duty"
          className="flex items-center justify-between gap-3 rounded-card border border-line bg-surface shadow-card p-4 font-semibold transition-colors hover:border-primary hover:bg-primary-soft"
        >
          <span className="flex items-center gap-3">
            <Moon aria-hidden className="size-5 text-primary" />
            {P.onDutyLink}
          </span>
          <ChevronLeft aria-hidden className="size-5 text-primary ltr:rotate-180" />
        </Link>

        <section className="flex flex-col gap-6" aria-labelledby="ambulances">
          <h2 id="ambulances" className="text-xl font-semibold">
            {P.byCity}
          </h2>
          {byCity
            .filter((x) => x.list.length > 0)
            .map(({ city, list }) => (
              <div key={city.id} className="flex flex-col gap-3">
                <h3 className="text-lg font-semibold">{pickName(locale, city.name, city.nameEn)}</h3>
                <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
                  {list.map((f) => (
                    <li key={f.id}>
                      <FacilityCard facility={f} headingLevel="h3" />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
        </section>
      </div>
    </PublicShell>
  );
}
