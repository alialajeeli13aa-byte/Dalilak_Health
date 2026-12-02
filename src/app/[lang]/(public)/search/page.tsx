import type { Metadata } from "next";
import { Suspense } from "react";
import { Search, UserRound } from "lucide-react";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { fmt, getDictionary, localeFrom, localizePath, pickName, plural } from "@/i18n";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/layout/illustration";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FacilityCard, FacilityCardSkeleton } from "@/components/facility/facility-card";
import { PageIntro } from "@/components/layout/page-intro";
import { PublicShell } from "@/components/layout/public-shell";
import { getCatalog, searchPublic } from "@/lib/data/public";

type SearchParams = PageProps<"/[lang]/search">["searchParams"];

export async function generateMetadata({ params }: PageProps<"/[lang]/search">): Promise<Metadata> {
  const t = getDictionary(localeFrom((await params).lang));
  return { title: t.search.title, description: t.search.metaDescription, robots: { index: false } };
}

export default async function SearchPage(props: PageProps<"/[lang]/search">) {
  const { t } = await getI18n();
  return (
    <PublicShell>
      <div className="flex flex-col gap-6">
        <PageIntro title={t.search.title} intro={t.search.hint} />
        <Suspense fallback={<SearchForm defaultValue="" />}>
          <SearchFormWithQuery searchParams={props.searchParams} />
        </Suspense>
        <Suspense fallback={<ResultsSkeleton />}>
          <Results searchParams={props.searchParams} />
        </Suspense>
      </div>
    </PublicShell>
  );
}

async function readQuery(searchParams: SearchParams): Promise<string> {
  const q = (await searchParams).q;
  return (Array.isArray(q) ? q[0] : q)?.trim().slice(0, 100) ?? "";
}

async function SearchFormWithQuery({ searchParams }: { searchParams: SearchParams }) {
  return <SearchForm defaultValue={await readQuery(searchParams)} />;
}

async function SearchForm({ defaultValue }: { defaultValue: string }) {
  const { t, locale } = await getI18n();
  return (
    <form action={localizePath(locale, "/search")} role="search" className="flex gap-2">
      <div className="relative flex-1">
        <Label htmlFor="q" className="sr-only">
          {t.search.label}
        </Label>
        <Search aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-ink-muted" />
        <Input
          id="q"
          name="q"
          type="search"
          defaultValue={defaultValue}
          placeholder={t.common.searchPlaceholder}
          className="h-12 ps-10 text-base"
          autoFocus={!defaultValue}
          enterKeyHint="search"
        />
      </div>
      <Button type="submit" className="h-12 px-6">
        {t.common.search}
      </Button>
    </form>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const q = await readQuery(searchParams);
  const { t, locale } = await getI18n();
  if (!q) return null;
  if (q.length < 2) return <p className="text-ink-muted">{t.search.minChars}</p>;

  const [{ facilities, doctors }, catalog] = await Promise.all([searchPublic(q), getCatalog()]);
  const serviceName = (id: string) => {
    const s = catalog.services.find((x) => x.id === id);
    return s ? pickName(locale, s.name, s.nameEn) : null;
  };
  const sep = locale === "ar" ? "، " : ", ";

  if (facilities.length === 0 && doctors.length === 0) {
    return (
      <EmptyState
        illustration="empty-search"
        actions={
          <Button asChild variant="outline">
            <Link href="/">{t.search.browseMap}</Link>
          </Button>
        }
      >
        <p className="text-ink">{fmt(t.search.noResults, { q })}</p>
      </EmptyState>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {facilities.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="res-facilities">
          <h2 id="res-facilities" className="text-xl font-semibold">
            {fmt(t.search.facilities, { n: facilities.length })}
          </h2>
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
            {facilities.map((f) => {
              const extra = f.matched
                .filter((m) => m !== "name")
                .map((m) => (m === "doctors" ? t.search.matchDoctors : serviceName(m.replace("service:", ""))))
                .filter((x): x is string => Boolean(x));
              return (
                <li key={f.id} className="flex flex-col gap-1">
                  <FacilityCard facility={f} />
                  {extra.length > 0 && (
                    <p className="px-1 text-sm text-ink-muted">{fmt(t.search.matched, { list: extra.join(sep) })}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {doctors.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="res-doctors">
          <h2 id="res-doctors" className="text-xl font-semibold">
            {fmt(t.search.doctors, { n: doctors.length })}
          </h2>
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
            {doctors.map((d) => {
              const places = d.places.map((p) => pickName(locale, p.name, p.nameEn));
              return (
                <li key={d.slug}>
                  <Link
                    href={`/d/${d.slug}`}
                    className="flex items-center gap-3 rounded-card border border-line bg-surface shadow-card p-4 transition-colors hover:border-primary/35"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                      <UserRound aria-hidden className="size-6" />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="font-semibold">
                        {t.common.doctorPrefix} {pickName(locale, d.fullName, d.fullNameEn)}
                      </span>
                      <span className="text-sm text-ink-muted">
                        {pickName(locale, d.specialty.name, d.specialty.nameEn)}
                        {d.title ? ` · ${d.title}` : ""}
                      </span>
                      <span className="truncate text-sm text-primary">
                        {places.length === 1 ? places[0] : fmt(plural(locale, places.length, t.search.worksIn), { list: places.join(sep) })}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
      {Array.from({ length: 4 }, (_, i) => (
        <FacilityCardSkeleton key={i} />
      ))}
    </div>
  );
}
