import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MapPin, Plane } from "lucide-react";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { alternatesFor, fmt, getDictionary, localeFrom, pickName, plural } from "@/i18n";
import { CallButton, DirectionsButton } from "@/components/facility/contact-actions";
import { DoctorToday } from "@/components/facility/doctor-today";
import { LiveStatus } from "@/components/facility/live-status";
import { TypeBadgeIcon } from "@/components/facility/type-icon";
import { VisitsList } from "@/components/facility/visits-list";
import { Illustration } from "@/components/layout/illustration";
import { PublicShell } from "@/components/layout/public-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { getDoctorDetails, getDoctorSlugs } from "@/lib/data/public";
import { formatTimeRange } from "@/lib/arabic";
import { facilityPath, siteUrl } from "@/lib/links";
import { jsonLdString } from "@/lib/seo";

export async function generateStaticParams() {
  const slugs = await getDoctorSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/d/[slug]">): Promise<Metadata> {
  const { slug, lang } = await params;
  const locale = localeFrom(lang);
  const t = getDictionary(locale);
  const d = await getDoctorDetails(slug);
  if (!d) return { title: t.doctorPage.notFound };
  const name = pickName(locale, d.fullName, d.fullNameEn);
  const specialty = pickName(locale, d.specialty.name, d.specialty.nameEn);
  const places = d.places.map((p) => pickName(locale, p.facility.name, p.facility.nameEn)).join(locale === "ar" ? "، " : ", ");
  return {
    title: fmt(t.doctorPage.metaTitle, { name, specialty }),
    description: fmt(t.doctorPage.metaDescription, {
      name,
      specialty,
      places: places ? (locale === "ar" ? ` في ${places}` : ` at ${places}`) : "",
    }),
    alternates: alternatesFor(locale, `/d/${d.slug}`),
  };
}

export default function DoctorPage(props: PageProps<"/[lang]/d/[slug]">) {
  return (
    <PublicShell>
      <Suspense
        fallback={
          <div className="flex flex-col gap-6" aria-busy="true">
            <Skeleton className="h-32 rounded-card" />
            <Skeleton className="h-24 rounded-card" />
            <Skeleton className="h-64 rounded-card" />
          </div>
        }
      >
        <DoctorContent params={props.params} />
      </Suspense>
    </PublicShell>
  );
}

async function DoctorContent({ params }: Pick<PageProps<"/[lang]/d/[slug]">, "params">) {
  const { slug } = await params;
  const [{ t, locale }, d] = await Promise.all([getI18n(), getDoctorDetails(slug)]);
  if (!d) notFound();

  const name = pickName(locale, d.fullName, d.fullNameEn);
  const specialty = pickName(locale, d.specialty.name, d.specialty.nameEn);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Physician",
    "@id": `${siteUrl()}/d/${d.slug}`,
    name: `${t.common.doctorPrefix} ${name}`,
    medicalSpecialty: specialty,
    description: d.bio ?? undefined,
    workLocation: d.places.map((p) => ({
      "@type": "MedicalOrganization",
      name: pickName(locale, p.facility.name, p.facility.nameEn),
      url: `${siteUrl()}${facilityPath(p.facility.slug)}`,
    })),
  };

  return (
    <article className="flex flex-col gap-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />

      {/* رأس على لوح الإرشاد: الاسم والتخصص في جهة، والصورة (أو رسمة محايدة) في الجهة الأخرى */}
      <header className="hero-surface grid overflow-hidden rounded-card md:grid-cols-[minmax(0,1fr)_260px]">
        <div className="flex flex-col gap-3 p-5 md:p-8">
          <p className="w-fit rounded-full bg-board-ink/10 px-3 py-1 text-sm font-semibold">{specialty}</p>
          <h1 className="text-[1.75rem] leading-tight font-bold md:text-[2.25rem]">
            {t.common.doctorPrefix} {name}
          </h1>
          <ul className="flex flex-wrap gap-2 text-sm">
            {d.title && <li className="rounded-full border border-board-ink/25 px-3 py-1">{d.title}</li>}
            <li className="rounded-full border border-board-ink/25 px-3 py-1">{plural(locale, d.places.length, t.doctorPage.workplaces)}</li>
            {d.visits.length > 0 && (
              <li className="rounded-full border border-board-ink/25 px-3 py-1">
                {t.doctorPage.upcomingVisits} · <span className="font-bold tabular-nums">{d.visits.length}</span>
              </li>
            )}
          </ul>
          {d.bio && (
            <p dir="auto" className="max-w-2xl text-board-ink/85">
              {d.bio}
            </p>
          )}
        </div>
        <div className="flex items-end justify-center px-5 pb-5 md:px-0 md:pt-6 md:pe-6 md:pb-0">
          {d.photo ? (
            <Image
              src={d.photo}
              alt=""
              width={240}
              height={280}
              unoptimized={d.photo.startsWith("data:")}
              className="aspect-[6/7] w-44 rounded-card bg-board-ink/10 object-cover md:w-full md:rounded-b-none"
            />
          ) : (
            <Illustration name="doctor-portrait" className="w-44 md:w-full" />
          )}
        </div>
      </header>

      {d.places.length > 0 && <DoctorToday places={d.places} />}

      {d.visits.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="visits-title">
          <h2 id="visits-title" className="flex items-center gap-2 text-xl font-semibold">
            <Plane aria-hidden className="size-5 text-primary rtl:-scale-x-100" />
            {t.doctorPage.upcomingVisits}
          </h2>
          <VisitsList visits={d.visits} />
        </section>
      )}

      {d.places.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="places-title">
          <h2 id="places-title" className="flex items-center gap-2 text-xl font-semibold">
            <MapPin aria-hidden className="size-5 text-primary" />
            {d.places.length === 1 ? t.doctorPage.workplace : plural(locale, d.places.length, t.doctorPage.workplaces)}
          </h2>
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
            {d.places.map(({ facility, schedules }) => {
              const facilityName = pickName(locale, facility.name, facility.nameEn);
              const city = pickName(locale, facility.cityName, facility.cityNameEn);
              return (
                <li key={facility.id} className="flex flex-col gap-4 rounded-card border border-line bg-surface shadow-card p-5">
                  <div className="flex items-start gap-3">
                    <TypeBadgeIcon type={facility.type} />
                    <div className="flex min-w-0 flex-col gap-1">
                      <h3 className="font-semibold">
                        <Link href={facilityPath(facility.slug)} className="hover:text-primary">
                          {facilityName}
                        </Link>
                      </h3>
                      <p className="text-sm text-ink-muted">
                        {t.types[facility.type]} · {locale === "ar" ? `${facility.address}، ${city}` : city}
                      </p>
                      <LiveStatus hours={facility.hours} is24_7={facility.is24_7} duties={facility.duties} />
                    </div>
                  </div>
                  <div className="rounded-lg bg-muted/60 p-3">
                    <p className="mb-1 text-sm font-semibold">{t.doctorPage.scheduleHere}</p>
                    {schedules.length === 0 ? (
                      <p className="text-sm text-ink-muted">{t.doctorPage.scheduleUnknown}</p>
                    ) : (
                      <ul className="flex flex-col text-sm">
                        {schedules.map((s) => (
                          <li key={s.id} className="flex justify-between gap-2 py-0.5">
                            <span className="font-medium">{t.days[s.day]}</span>
                            <span className="tabular-nums">{formatTimeRange(s.startsAt, s.endsAt, locale)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="mt-auto grid grid-cols-2 gap-2">
                    <CallButton facility={{ ...facility, name: facilityName }} />
                    <DirectionsButton facility={{ ...facility, name: facilityName }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </article>
  );
}
