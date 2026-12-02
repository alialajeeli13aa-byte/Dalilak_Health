import type { Metadata } from "next";
import { BadgeCheck, Star } from "lucide-react";
import type { FacilityStatus } from "@/types/domain";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { fmt, getDictionary, localeFrom, localizePath, pickName } from "@/i18n";
import { PageHeader } from "@/components/dashboard/form-parts";
import { TypeBadgeIcon } from "@/components/facility/type-icon";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { requireSuperAdmin } from "@/lib/auth";
import { getStore } from "@/lib/data/store";
import { licenseStatus, planFor } from "@/lib/data/queries";
import { LICENSE_TONE, StatusPill } from "@/components/dashboard/status-pill";
import { normalizeArabic } from "@/lib/arabic";
import { cn } from "@/lib/utils";
import { LicenseReview } from "./license-review";
import { FacilityRowActions } from "./row-actions";

export async function generateMetadata({ params }: PageProps<"/[lang]/admin/facilities">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).admin.facilities.title };
}

const TABS: (FacilityStatus | "all")[] = ["all", "pending", "active", "suspended"];

export default async function AdminFacilities(props: PageProps<"/[lang]/admin/facilities">) {
  await requireSuperAdmin();
  const { t, locale } = await getI18n();
  const F = t.admin.facilities;
  const sp = await props.searchParams;
  const status = (typeof sp.status === "string" ? sp.status : "all") as FacilityStatus | "all";
  /** تبويب «تراخيص للمراجعة»: آخر ترخيص مرفوع قيد المراجعة */
  const licenseFilter = sp.license === "pending";
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const s = getStore();
  const now = new Date();
  const nq = normalizeArabic(q);

  const withLicense = s.facilities.map((f) => ({ f, license: licenseStatus(f.id, now) }));
  const pendingLicenses = withLicense.filter((x) => x.license.state === "pending").length;

  const rows = withLicense
    .filter(({ license }) => !licenseFilter || license.state === "pending")
    .map(({ f }) => f)
    .filter((f) => licenseFilter || status === "all" || f.status === status)
    .filter((f) => !nq || f.nameNormalized.includes(nq) || (f.nameEn ?? "").toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending") || b.createdAt.localeCompare(a.createdAt))
    .map((f) => {
      const city = s.cities.find((c) => c.id === f.cityId);
      return {
        id: f.id,
        slug: f.slug,
        name: pickName(locale, f.name, f.nameEn),
        type: f.type,
        city: city ? pickName(locale, city.name, city.nameEn) : "",
        status: f.status,
        isFeatured: f.isFeatured,
        plan: planFor(f.id, now),
        license: licenseStatus(f.id, now),
      };
    });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={F.title} description={F.description} />

      <div className="flex flex-col gap-3">
        <nav aria-label={F.statusFilter} className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
          <ul className="flex gap-2">
            <li className="shrink-0">
              <Link
                href="/admin/facilities?license=pending"
                aria-current={licenseFilter ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-medium",
                  licenseFilter ? "border-2 border-ink bg-signal-soft font-bold" : "border-line bg-surface hover:border-primary",
                )}
              >
                {t.license.pendingTab}
                {pendingLicenses > 0 && (
                  <span className="grid min-w-5 place-items-center rounded-full bg-closing px-1 text-xs text-white">{pendingLicenses}</span>
                )}
              </Link>
            </li>
            {TABS.map((tab) => (
              <li key={tab} className="shrink-0">
                <Link
                  href={tab === "all" ? "/admin/facilities" : `/admin/facilities?status=${tab}`}
                  aria-current={status === tab ? "page" : undefined}
                  className={cn(
                    "inline-flex h-10 items-center rounded-lg border px-4 text-sm font-medium",
                    status === tab ? "border-2 border-ink bg-signal-soft font-bold" : "border-line bg-surface hover:border-primary",
                  )}
                >
                  {tab === "all" ? F.all : F.statuses[tab]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <form className="flex gap-2" role="search" action={localizePath(locale, "/admin/facilities")}>
          {status !== "all" && <input type="hidden" name="status" value={status} />}
          <Input name="q" type="search" defaultValue={q} placeholder={F.searchPlaceholder} aria-label={F.searchPlaceholder} className="max-w-sm" />
          <Button type="submit" variant="outline">
            {t.common.search}
          </Button>
        </form>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-card border border-dashed border-line bg-surface p-5 text-ink-muted">{F.none}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4 lg:flex-row lg:items-center">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <TypeBadgeIcon type={r.type} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="font-semibold">{r.name}</p>
                  <p className="text-sm text-ink-muted">
                    {t.types[r.type]} · {r.city} · {fmt(F.plan, { plan: pickName(locale, r.plan.name, r.plan.nameEn) })}
                  </p>
                  {/* سطر حالة واحد: الحالة، ثم «مرخّصة» أو مشكلة الترخيص (لا الاثنين)، ثم الظهور الأول */}
                  <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <StatusPill tone={r.status === "active" ? "ok" : r.status === "pending" ? "warn" : "danger"}>
                      {F.statuses[r.status]}
                    </StatusPill>
                    {r.license.valid ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                        <BadgeCheck aria-hidden className="size-3.5" />
                        {t.common.verified}
                      </span>
                    ) : (
                      <StatusPill tone={LICENSE_TONE[r.license.state]}>
                        {t.dashboard.nav.license}: {t.license.statuses[r.license.state]}
                      </StatusPill>
                    )}
                    {r.isFeatured && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-ink-muted">
                        <Star aria-hidden className="size-3.5" />
                        {F.featured}
                        {!r.plan.features.featured && F.featuredInactive}
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-start gap-2 lg:flex-col lg:items-end">
                <LicenseReview
                  license={r.license.latest}
                  state={r.license.state}
                  facilityName={r.name}
                  facilityPending={r.status === "pending"}
                />
                <FacilityRowActions
                  facility={{ id: r.id, slug: r.slug, name: r.name, status: r.status, isFeatured: r.isFeatured, licensed: Boolean(r.license.valid) }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
