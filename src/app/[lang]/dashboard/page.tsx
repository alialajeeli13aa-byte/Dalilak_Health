import { AlertTriangle, CheckCircle2, ChevronLeft, Circle, Clock, ExternalLink, Hourglass, Lock, PartyPopper, ShieldAlert } from "lucide-react";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { fmt, pickName, plural } from "@/i18n";
import { Panel } from "@/components/dashboard/form-parts";
import { TypeIcon } from "@/components/facility/type-icon";
import { getDashboardContext } from "@/lib/dashboard";
import { facilityRequests, LICENSE_WARNING_DAYS, licenseStatus } from "@/lib/data/queries";
import { getStore } from "@/lib/data/store";
import { formatDate } from "@/lib/arabic";
import { facilityPath } from "@/lib/links";
import { daysUntil, EXPIRY_WARNING_DAYS } from "@/lib/plans";
import { FacilitySwitcher } from "./facility-switcher";
import { ConfirmDataButton, ReportsPanel } from "./reports-panel";

export default async function DashboardHome(props: PageProps<"/[lang]/dashboard">) {
  const [{ t, locale }, { facility, plan, subscription, facilities, now }] = await Promise.all([getI18n(), getDashboardContext()]);
  const H = t.dashboard.home;
  const welcome = (await props.searchParams).welcome === "1";
  const store = getStore();
  const planName = pickName(locale, plan.name, plan.nameEn);

  const hours = store.hours.get(facility.id) ?? [];
  const serviceCount = store.facilityServices.filter((x) => x.facilityId === facility.id).length;
  const doctorCount = store.affiliations.filter((a) => a.facilityId === facility.id).length;
  const isPharmacy = facility.type === "pharmacy";
  const upcomingDuties = store.duties.filter((d) => d.facilityId === facility.id && Date.parse(d.endsAt) > now.getTime()).length;
  const openReports = store.reports
    .filter((r) => r.facilityId === facility.id && r.status === "open")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => ({ id: r.id, kind: r.kind, note: r.note, createdAt: r.createdAt }));
  const remaining = subscription ? daysUntil(subscription.endsAt, now) : null;
  const date = (iso: string) => formatDate(iso, undefined, locale);

  // الترخيص: تنبيه عند غيابه أو رفضه أو انتهائه أو قرب انتهائه
  const license = licenseStatus(facility.id, now);
  const licenseDaysLeft = license.valid ? daysUntil(`${license.valid.expiresOn}T23:59:59Z`, now) : null;

  // نتيجة آخر طلب اشتراك خلال أسبوعين
  const lastRequest = facilityRequests(facility.id)[0];
  const recentReview =
    lastRequest?.reviewedAt && now.getTime() - Date.parse(lastRequest.reviewedAt) < 14 * 86_400_000 ? lastRequest : null;
  const requestPlan = recentReview ? store.plans.find((p) => p.id === recentReview.planId) : undefined;

  // ميزات الباقة: المتاحة تفتح قسمها مباشرة، والمقفلة تدعو للترقية
  const features = [
    { key: "doctors" as const, on: plan.features.doctors, href: "/dashboard/doctors" },
    { key: "visits" as const, on: plan.features.doctors, href: "/dashboard/visits" },
    { key: "gallery" as const, on: plan.features.gallery, href: "/dashboard/gallery" },
    { key: "stats" as const, on: plan.features.analytics, href: "/dashboard/stats" },
    { key: "featured" as const, on: plan.features.featured, href: null },
  ];

  // قائمة إكمال البيانات
  const checklist = [
    ...(isPharmacy ? [{ done: upcomingDuties > 0, label: H.checklist.duties, href: "/dashboard/duties" }] : []),
    { done: Boolean(facility.description), label: H.checklist.profile, href: "/dashboard/profile" },
    { done: facility.is24_7 || hours.length > 0, label: H.checklist.hours, href: "/dashboard/hours" },
    { done: serviceCount > 0, label: H.checklist.services, href: "/dashboard/services" },
  ];
  const doneCount = checklist.filter((c) => c.done).length;

  return (
    <div className="flex flex-col gap-6">
      {/* رأس ترحيبي بتدرج الهوية */}
      <header className="hero-surface relative flex flex-wrap items-end justify-between gap-4 overflow-hidden rounded-card p-5 shadow-card md:p-7">
        <TypeIcon type={facility.type} className="pointer-events-none absolute -end-6 -bottom-10 size-44 -rotate-12 opacity-20 brightness-0 invert" />
        <div className="relative flex flex-col gap-2">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 font-semibold">{t.types[facility.type]}</span>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 font-semibold">{fmt(H.plan, { plan: planName })}</span>
          </p>
          <h1 className="text-[1.75rem] leading-tight font-bold md:text-[2.25rem]">{pickName(locale, facility.name, facility.nameEn)}</h1>
        </div>
        {facility.status === "active" && (
          <Link
            href={facilityPath(facility.slug)}
            target="_blank"
            className="relative inline-flex h-11 items-center gap-2 rounded-lg bg-white px-4 font-bold text-[#1d4ed8] shadow-sm transition-colors hover:bg-white/90"
          >
            <ExternalLink aria-hidden className="size-5" />
            {H.viewPublic}
          </Link>
        )}
      </header>

      {facilities.length > 1 && <FacilitySwitcher facilities={facilities} current={facility.id} />}

      {welcome && (
        <Notice tone="ok" icon={<CheckCircle2 aria-hidden className="size-5" />}>
          {H.welcome}
        </Notice>
      )}
      {facility.status === "pending" && (
        <Notice tone="warn" icon={<Hourglass aria-hidden className="size-5" />}>
          {H.pending}
        </Notice>
      )}
      {facility.status === "suspended" && (
        <Notice tone="danger" icon={<AlertTriangle aria-hidden className="size-5" />}>
          {H.suspended}
        </Notice>
      )}
      {remaining !== null && remaining <= EXPIRY_WARNING_DAYS && subscription && (
        <Notice tone="warn" icon={<Clock aria-hidden className="size-5" />}>
          {fmt(H.expiring, {
            plan: planName,
            days: plural(locale, Math.max(0, remaining), H.expiringDays),
            date: formatDate(subscription.endsAt, undefined, locale),
          })}{" "}
          <Link href="/dashboard/subscription" className="font-semibold underline">
            {H.renew}
          </Link>
        </Notice>
      )}

      {recentReview?.status === "approved" && requestPlan && (
        <Notice tone="ok" icon={<PartyPopper aria-hidden className="size-5" />}>
          {fmt(t.requests.noticeApproved, { plan: pickName(locale, requestPlan.name, requestPlan.nameEn) })}
        </Notice>
      )}
      {recentReview?.status === "rejected" && requestPlan && (
        <Notice tone="danger" icon={<AlertTriangle aria-hidden className="size-5" />}>
          {fmt(t.requests.noticeRejected, {
            plan: pickName(locale, requestPlan.name, requestPlan.nameEn),
            reason: recentReview.rejectionReason ?? "",
          })}{" "}
          <Link href="/dashboard/subscription" className="font-semibold underline">
            {t.dashboard.nav.subscription}
          </Link>
        </Notice>
      )}

      {(license.state === "missing" || license.state === "rejected" || license.state === "expired") && (
        <Notice tone="danger" icon={<ShieldAlert aria-hidden className="size-5" />}>
          {license.state === "missing"
            ? t.license.noticeMissing
            : license.state === "rejected"
              ? fmt(t.license.noticeRejected, { reason: license.latest?.rejectionReason ?? "" })
              : t.license.noticeExpired}{" "}
          <Link href="/dashboard/license" className="font-semibold underline">
            {t.license.openLicense}
          </Link>
        </Notice>
      )}
      {license.valid && licenseDaysLeft !== null && licenseDaysLeft <= LICENSE_WARNING_DAYS && license.state === "approved" && (
        <Notice tone="warn" icon={<ShieldAlert aria-hidden className="size-5" />}>
          {fmt(t.license.noticeExpiring, {
            days: plural(locale, Math.max(0, licenseDaysLeft), H.expiringDays),
            date: date(license.valid.expiresOn),
          })}{" "}
          <Link href="/dashboard/license" className="font-semibold underline">
            {t.license.openLicense}
          </Link>
        </Notice>
      )}

      {openReports.length > 0 && <ReportsPanel reports={openReports} />}

      <div className={`grid gap-2 sm:gap-4 ${isPharmacy ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}>
        <Stat label={H.stats.services} value={serviceCount} href="/dashboard/services" />
        {isPharmacy && <Stat label={H.stats.duties} value={upcomingDuties} href="/dashboard/duties" />}
        <Stat label={H.stats.doctors} value={plan.features.doctors ? doctorCount : "—"} href="/dashboard/doctors" />
        <Stat
          label={H.stats.plan}
          value={planName}
          href="/dashboard/subscription"
          sub={subscription ? fmt(H.until, { date: formatDate(subscription.endsAt, undefined, locale) }) : H.noSubscription}
        />
      </div>

      <Panel title={t.planFeatures.title}>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => {
            const label = t.planFeatures.items[f.key];
            const inner = (
              <>
                <span
                  className={`grid size-9 shrink-0 place-items-center rounded-lg ${f.on ? "bg-open/15 text-open-text" : "bg-muted text-ink-muted"}`}
                >
                  {f.on ? <CheckCircle2 aria-hidden className="size-5" /> : <Lock aria-hidden className="size-4" />}
                </span>
                <span className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span className="font-semibold">{label}</span>
                  <span className={`text-xs ${f.on ? "text-open-text" : "text-ink-muted"}`}>
                    {f.on ? t.planFeatures.unlocked : t.planFeatures.locked}
                  </span>
                </span>
                {(f.href || !f.on) && <ChevronLeft aria-hidden className="size-4 text-ink-muted ltr:rotate-180" />}
              </>
            );
            const cls = "flex min-h-14 items-center gap-3 rounded-xl border border-line p-3 transition-colors hover:border-primary/40";
            return (
              <li key={f.key}>
                {f.on && f.href ? (
                  <Link href={f.href} className={cls}>
                    {inner}
                  </Link>
                ) : !f.on ? (
                  <Link href="/dashboard/subscription" className={`${cls} bg-surface-2`}>
                    {inner}
                  </Link>
                ) : (
                  <div className={cls}>{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={H.checklistTitle}>
          <div className="flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className="h-full rounded-full bg-primary" style={{ width: `${(doneCount / checklist.length) * 100}%` }} />
            </div>
            <span className="text-sm font-semibold text-ink-muted tabular-nums">
              {doneCount}/{checklist.length}
            </span>
          </div>
          <ul className="flex flex-col gap-1">
            {checklist.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="flex min-h-11 items-center gap-3 rounded-lg px-2 hover:bg-muted">
                  {item.done ? (
                    <CheckCircle2 aria-hidden className="size-5 shrink-0 text-open" />
                  ) : (
                    <Circle aria-hidden className="size-5 shrink-0 text-ink-muted/50" />
                  )}
                  <span className={item.done ? "text-ink-muted line-through" : ""}>{item.label}</span>
                  <span className="sr-only">{item.done ? H.done : H.todo}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title={H.upToDateTitle}>
          <p className="text-ink-muted">{H.upToDateBody}</p>
          <ConfirmDataButton updatedAt={facility.updatedAt} />
        </Panel>
      </div>
    </div>
  );
}

function Notice({ tone, icon, children }: { tone: "ok" | "warn" | "danger"; icon: React.ReactNode; children: React.ReactNode }) {
  const cls = {
    ok: "border-open/30 bg-open/10 text-open-text",
    warn: "border-closing/40 bg-closing/10 text-closing-text",
    danger: "border-destructive/30 bg-destructive/10 text-destructive",
  }[tone];
  return (
    <div role={tone === "ok" ? "status" : "alert"} className={`flex items-start gap-3 rounded-card border p-4 ${cls}`}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <p>{children}</p>
    </div>
  );
}

function Stat({ label, value, href, sub }: { label: string; value: string | number; href: string; sub?: string }) {
  return (
    <Link
      href={href}
      className="flex min-w-0 flex-col gap-1 rounded-card border border-line bg-surface shadow-card p-3 transition-colors hover:border-primary/40 sm:p-5"
    >
      <span className="truncate text-xs font-medium text-ink-muted sm:text-sm">{label}</span>
      <span className="truncate text-xl font-bold sm:text-[1.75rem] sm:leading-tight">{value}</span>
      {sub && <span className="hidden truncate text-sm text-ink-muted sm:block">{sub}</span>}
    </Link>
  );
}
