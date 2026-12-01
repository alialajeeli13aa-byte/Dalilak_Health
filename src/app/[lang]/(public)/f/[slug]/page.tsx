import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import {
  BadgeCheck,
  CalendarClock,
  ChevronLeft,
  Clock,
  Images,
  Info,
  ListChecks,
  Mail,
  MapPin,
  MessageCircle,
  Moon,
  Phone,
  Plane,
  Stethoscope,
} from "lucide-react";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { fmt, getDictionary, isLocale, localizePath, pickName } from "@/i18n";
import { Button } from "@/components/ui/button";
import { CallButton, DirectionsButton, ShareButton } from "@/components/facility/contact-actions";
import { DoctorsList } from "@/components/facility/doctors-list";
import { DutySchedule } from "@/components/facility/duty-schedule";
import { FacilityPageSkeleton } from "@/components/facility/facility-skeleton";
import { HoursTable } from "@/components/facility/hours-table";
import { LastUpdated } from "@/components/facility/last-updated";
import { LiveStatus } from "@/components/facility/live-status";
import { MiniMapLoader } from "@/components/facility/mini-map-loader";
import { PhoneNumber } from "@/components/facility/phone-number";
import { ReportDialog } from "@/components/facility/report-dialog";
import { TypeBadgeIcon, TypeIcon } from "@/components/facility/type-icon";
import { TYPE_COLORS } from "@/components/facility/type-shapes";
import { ViewTracker } from "@/components/facility/view-tracker";
import { VisitsList } from "@/components/facility/visits-list";
import { PublicShell } from "@/components/layout/public-shell";
import { getActiveSlugs, getFacilityDetails } from "@/lib/data/public";
import { telHref } from "@/lib/arabic";
import { facilityPath, whatsappUrl } from "@/lib/links";
import { facilityJsonLd, jsonLdString } from "@/lib/seo";
import { FACILITY_TYPE_URL } from "@/lib/strings";

export async function generateStaticParams() {
  const slugs = await getActiveSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/f/[slug]">): Promise<Metadata> {
  const { slug, lang } = await params;
  const locale = isLocale(lang) ? lang : "ar";
  const t = getDictionary(locale);
  const f = await getFacilityDetails(slug);
  if (!f) return { title: t.facility.notFound };
  const name = pickName(locale, f.name, f.nameEn);
  const city = pickName(locale, f.city.name, f.city.nameEn);
  const typeLabel = t.types[f.type];
  const description =
    (locale === "ar" && f.description) || fmt(t.facility.metaDescription, { type: typeLabel, city, address: f.address });
  return {
    title: `${name} — ${fmt(t.facility.inCity, { type: typeLabel, city })}`,
    description,
    alternates: {
      canonical: localizePath(locale, facilityPath(f.slug)),
      languages: { ar: facilityPath(f.slug), en: localizePath("en", facilityPath(f.slug)) },
    },
    openGraph: {
      title: name,
      description,
      type: "website",
      locale: locale === "ar" ? "ar_LY" : "en_GB",
      images: f.coverImage && !f.coverImage.startsWith("data:") ? [f.coverImage] : undefined,
    },
  };
}

export default function FacilityPage(props: PageProps<"/[lang]/f/[slug]">) {
  return (
    <PublicShell wide>
      <Suspense fallback={<FacilityPageSkeleton />}>
        <FacilityContent params={props.params} />
      </Suspense>
    </PublicShell>
  );
}

async function FacilityContent({ params }: Pick<PageProps<"/[lang]/f/[slug]">, "params">) {
  const { slug } = await params;
  const [{ t, locale }, f] = await Promise.all([getI18n(), getFacilityDetails(slug)]);
  if (!f) notFound();

  const name = pickName(locale, f.name, f.nameEn);
  const city = pickName(locale, f.city.name, f.city.nameEn);
  const target = { id: f.id, name, phone: f.phone, lat: f.lat, lng: f.lng };
  const isPharmacy = f.type === "pharmacy";

  return (
    <article className="flex flex-col gap-6 pb-24 md:pb-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(facilityJsonLd(f)) }} />
      <ViewTracker facilityId={f.id} />

      <nav aria-label={t.nav.breadcrumb} className="text-sm text-ink-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-primary">
              {t.nav.map}
            </Link>
          </li>
          <li aria-hidden>
            <ChevronLeft className="size-4 ltr:rotate-180" />
          </li>
          <li>
            <Link href={`/${f.city.slug}/${FACILITY_TYPE_URL[f.type]}`} className="hover:text-primary">
              {fmt(t.cityType.title, { plural: t.typesPlural[f.type], city })}
            </Link>
          </li>
        </ol>
      </nav>

      {/* الرأس */}
      <header className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
        {f.coverImage ? (
          <div className="relative aspect-[16/5] bg-muted">
            <Image
              src={f.coverImage}
              alt=""
              fill
              priority
              sizes="(min-width: 1152px) 1152px, 100vw"
              unoptimized={f.coverImage.startsWith("data:")}
              className="object-cover"
            />
          </div>
        ) : (
          // دون صورة غلاف: شريط بلون القسم مع شكله مكبّراً
          <div
            aria-hidden
            className="relative h-28 overflow-hidden md:h-36"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, rgb(255 255 255 / 0.16) 1px, transparent 0), linear-gradient(135deg, ${TYPE_COLORS[f.type]}, color-mix(in srgb, ${TYPE_COLORS[f.type]} 55%, #06b6d4))`,
              backgroundSize: "22px 22px, 100% 100%",
            }}
          >
            <TypeIcon type={f.type} className="absolute end-8 -bottom-14 size-48 -rotate-12 opacity-25 brightness-0 invert" />
          </div>
        )}
        <div className="flex flex-col gap-5 p-5 pt-0 md:flex-row md:items-end md:justify-between md:p-7 md:pt-0">
          <div className="flex flex-col gap-4">
            {f.logo ? (
              <Image
                src={f.logo}
                alt=""
                width={80}
                height={80}
                unoptimized={f.logo.startsWith("data:")}
                className="relative -mt-10 size-20 shrink-0 rounded-2xl border-4 border-surface object-cover"
              />
            ) : (
              <span className="relative -mt-10 w-fit rounded-[1.25rem] border-4 border-surface bg-surface shadow-card">
                <TypeBadgeIcon type={f.type} size="lg" />
              </span>
            )}
            <div className="flex min-w-0 flex-col gap-2">
              <h1 className="text-2xl leading-tight font-bold md:text-[2.25rem]">
                {name}
                {f.showVerified && (
                  <BadgeCheck aria-label={t.common.verified} className="ms-2 inline size-6 align-[-3px] text-primary" />
                )}
              </h1>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-muted">
                <span
                  className="rounded-md px-2 py-0.5 text-sm font-semibold text-ink"
                  style={{ backgroundColor: `color-mix(in srgb, ${TYPE_COLORS[f.type]} 14%, transparent)` }}
                >
                  {t.types[f.type]}
                </span>
                <span>{city}</span>
                {f.showVerified && (
                  <>
                    <span aria-hidden>·</span>
                    <span className="font-medium text-primary">{t.common.verified}</span>
                  </>
                )}
              </p>
              <LiveStatus hours={f.hours} is24_7={f.is24_7} duties={f.duties} size="md" />
            </div>
          </div>
          <div className="hidden shrink-0 gap-2 md:flex">
            <CallButton facility={target} label={t.common.callNow} size="lg" />
            <DirectionsButton facility={target} size="lg" />
            <ShareButton title={name} size="lg" />
          </div>
        </div>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          {f.description && (
            <Section title={t.facility.about} icon={<Info aria-hidden />}>
              <p dir="auto" className="whitespace-pre-line text-ink">
                {f.description}
              </p>
            </Section>
          )}

          {isPharmacy && (
            <Section title={t.facility.dutySchedule} icon={<Moon aria-hidden />}>
              <DutySchedule duties={f.duties} />
            </Section>
          )}

          <Section title={t.facility.hours} icon={<Clock aria-hidden />} flush>
            <HoursTable hours={f.hours} is24_7={f.is24_7} />
          </Section>

          {f.visits && f.visits.length > 0 && (
            <Section title={t.facility.visiting} icon={<Plane aria-hidden />} id="visits">
              <VisitsList visits={f.visits} showFacility={false} />
            </Section>
          )}

          {f.doctors && (
            <Section title={t.facility.doctors} icon={<Stethoscope aria-hidden />} id="doctors">
              <DoctorsList doctors={f.doctors} />
            </Section>
          )}

          {f.services.length > 0 && (
            <Section title={t.facility.services} icon={<ListChecks aria-hidden />}>
              <ul className="flex flex-wrap gap-2">
                {f.services.map((s) => (
                  <li key={s.id} className="rounded-full bg-primary-soft px-3 py-1.5 text-sm font-medium text-primary">
                    {pickName(locale, s.name, s.nameEn)}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {f.photos && f.photos.length > 0 && (
            <Section title={t.facility.photos} icon={<Images aria-hidden />}>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {f.photos.map((p) => (
                  <li key={p.id} className="relative aspect-square overflow-hidden rounded-xl bg-muted">
                    <Image
                      src={p.url}
                      alt={fmt(t.facility.photoAlt, { name })}
                      fill
                      sizes="(min-width: 640px) 33vw, 50vw"
                      unoptimized={p.url.startsWith("data:")}
                      className="object-cover"
                    />
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>

        <aside className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-24 lg:self-start">
          <Section title={t.facility.contact} icon={<Phone aria-hidden />} flush>
            <ul className="flex flex-col divide-y divide-line">
              {f.phones.map((p) => (
                <li key={p}>
                  <a href={telHref(p)} className="flex min-h-13 items-center gap-3 px-5 hover:bg-muted">
                    <Phone aria-hidden className="size-5 text-primary" />
                    <PhoneNumber phone={p} className="font-semibold tracking-wide" />
                  </a>
                </li>
              ))}
              {f.whatsapp && (
                <li>
                  <a
                    href={whatsappUrl(f.whatsapp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-13 items-center gap-3 px-5 hover:bg-muted"
                  >
                    <MessageCircle aria-hidden className="size-5 text-primary" />
                    <span>
                      {t.common.whatsapp} · <PhoneNumber phone={f.whatsapp} />
                    </span>
                  </a>
                </li>
              )}
              {f.email && (
                <li>
                  <a href={`mailto:${f.email}`} className="flex min-h-13 items-center gap-3 px-5 hover:bg-muted">
                    <Mail aria-hidden className="size-5 text-primary" />
                    <span dir="ltr">{f.email}</span>
                  </a>
                </li>
              )}
            </ul>
          </Section>

          <Section title={t.facility.address} icon={<MapPin aria-hidden />}>
            <p>
              <span dir="auto">{f.address}</span>
              {locale === "ar" ? "، " : ", "}
              {city}
            </p>
            <div className="mt-3 h-56 overflow-hidden rounded-xl border border-line">
              <MiniMapLoader lat={f.lat} lng={f.lng} type={f.type} name={name} />
            </div>
            <Button asChild variant="link" className="mt-1 h-auto px-0">
              <Link href={`/?city=${f.city.slug}`}>{t.facility.nearbyOnMap}</Link>
            </Button>
          </Section>

          <div className="flex flex-col gap-3 rounded-card border border-dashed border-line p-5">
            <p className="flex items-center gap-2 text-sm text-ink-muted">
              <CalendarClock aria-hidden className="size-4" />
              <LastUpdated iso={f.updatedAt} />
            </p>
            <ReportDialog facilityId={f.id} facilityName={name} />
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 gap-2 border-t border-line bg-surface/95 p-3 backdrop-blur md:hidden">
        <CallButton facility={target} />
        <DirectionsButton facility={target} />
        <ShareButton title={name} />
      </div>
    </article>
  );
}

function Section({
  title,
  icon,
  id,
  flush = false,
  children,
}: {
  title: string;
  icon: ReactNode;
  id?: string;
  /** دون حشوة داخلية (للجداول والقوائم التي تلمس الحواف) */
  flush?: boolean;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 overflow-hidden rounded-card border border-line bg-surface shadow-card">
      <h2 className="flex items-center gap-2.5 border-b border-line px-5 py-3.5 text-lg font-semibold [&_svg]:size-5 [&_svg]:text-primary">
        {icon}
        {title}
      </h2>
      <div className={flush ? "" : "p-5"}>{children}</div>
    </section>
  );
}
