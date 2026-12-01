import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Activity, Banknote, Building2, Download, Flag, PhoneCall, ShieldCheck, Wallet } from "lucide-react";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { fmt, getDictionary, localeFrom, pickName, plural } from "@/i18n";
import { BarList, ColumnChart } from "@/components/dashboard/charts";
import { PrintButton } from "@/components/dashboard/print-button";
import { PageHeader, Panel } from "@/components/dashboard/form-parts";
import { LICENSE_TONE, StatusPill } from "@/components/dashboard/status-pill";
import { TypeIcon } from "@/components/facility/type-icon";
import { requireSuperAdmin } from "@/lib/auth";
import { platformReport, REPORT_PERIODS, type ReportPeriod } from "@/lib/data/reports";
import { formatDate } from "@/lib/arabic";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/admin/analytics">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).admin.analytics.title };
}

export default async function AdminAnalytics(props: PageProps<"/[lang]/admin/analytics">) {
  await requireSuperAdmin();
  const { t, locale } = await getI18n();
  const A = t.admin.analytics;
  const sp = await props.searchParams;
  const requested = Number(typeof sp.days === "string" ? sp.days : 30);
  const days: ReportPeriod = (REPORT_PERIODS as readonly number[]).includes(requested) ? (requested as ReportPeriod) : 30;
  const now = new Date();
  const r = platformReport(now, days);
  const lyd = (n: number) => fmt(A.lyd, { n: n.toLocaleString("en") });
  const date = (iso: string) => formatDate(iso, undefined, locale);
  const month = (key: string) => formatDate(`${key}-15`, { month: "short", year: "numeric" }, locale);

  const licensedCount = r.licenses.byState.find((x) => x.key === "approved")?.count ?? 0;
  const licensedPct = r.facilities.active ? Math.round((licensedCount / r.facilities.active) * 100) : 0;
  const paidActive = r.subscriptions.byPlan.filter((p) => p.key !== "free").reduce((sum, p) => sum + p.count, 0);
  const contacts = r.activity.totals.call + r.activity.totals.directions;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={A.title}
        description={A.description}
        actions={
          <nav aria-label={A.period} className="flex gap-1 rounded-xl border border-line bg-surface p-1 print:hidden">
            {REPORT_PERIODS.map((d) => (
              <Link
                key={d}
                href={`/admin/analytics?days=${d}`}
                aria-current={d === days ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center rounded-lg px-3 text-sm font-semibold",
                  d === days ? "bg-primary text-primary-foreground" : "text-ink-muted hover:bg-muted",
                )}
              >
                {plural(locale, d, A.days)}
              </Link>
            ))}
          </nav>
        }
      />
      <p className="hidden text-sm text-ink-muted print:block">
        {fmt(A.printedOn, {
          period: plural(locale, days, A.days),
          date: formatDate(now, { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" }, locale),
        })}
      </p>

      {/* الأرقام الرئيسية */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi icon={<Building2 aria-hidden />} label={A.kpi.facilities} value={r.facilities.total} hint={fmt(A.kpi.activeOf, { n: r.facilities.active, p: r.facilities.pending })} />
        <Kpi icon={<ShieldCheck aria-hidden />} label={A.kpi.licensed} value={licensedCount} hint={fmt(A.kpi.licensedHint, { p: licensedPct })} />
        <Kpi icon={<Wallet aria-hidden />} label={A.kpi.subscriptions} value={paidActive} hint={plural(locale, r.subscriptions.pendingRequests, A.kpi.subscriptionsHint)} />
        <Kpi icon={<Banknote aria-hidden />} label={A.kpi.mrr} value={lyd(r.subscriptions.monthlyRevenue)} hint={A.kpi.mrrHint} />
        <Kpi icon={<Banknote aria-hidden />} label={A.kpi.revenue} value={lyd(r.subscriptions.revenueInPeriod)} hint={plural(locale, r.subscriptions.approvedRequests, A.kpi.revenueHint)} />
        <Kpi icon={<Activity aria-hidden />} label={A.kpi.views} value={r.activity.totals.view} />
        <Kpi
          icon={<PhoneCall aria-hidden />}
          label={A.kpi.contacts}
          value={contacts}
          hint={fmt(A.kpi.contactsHint, { calls: r.activity.totals.call, directions: r.activity.totals.directions })}
        />
        <Kpi icon={<Flag aria-hidden />} label={A.kpi.openReports} value={r.reports.open} hint={plural(locale, r.reports.inPeriod, A.kpi.openReportsHint)} />
      </div>

      {/* النشاط اليومي: ثلاث سلاسل بمقاييس مختلفة ← ثلاثة رسوم منفصلة بدل محورين */}
      <Panel title={A.activity}>
        <div className="grid gap-6 md:grid-cols-3">
          <ColumnChart title={A.views} points={r.activity.daily.map((d) => ({ key: d.date, value: d.view }))} />
          <ColumnChart title={A.calls} points={r.activity.daily.map((d) => ({ key: d.date, value: d.call }))} />
          <ColumnChart title={A.directions} points={r.activity.daily.map((d) => ({ key: d.date, value: d.directions }))} />
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={A.byType}>
          <BarList
            label={A.byType}
            items={r.facilities.byType.map((x) => ({
              key: x.key,
              value: x.count,
              label: (
                <span className="flex items-center gap-2">
                  <TypeIcon type={x.key} className="size-5 shrink-0" />
                  {t.types[x.key]}
                </span>
              ),
            }))}
          />
        </Panel>
        <Panel title={A.byCity}>
          <BarList label={A.byCity} items={r.facilities.byCity.map((c) => ({ key: c.key, value: c.count, label: pickName(locale, c.name, c.nameEn) }))} />
        </Panel>
        <Panel title={A.byPlan}>
          <BarList label={A.byPlan} items={r.subscriptions.byPlan.map((p) => ({ key: p.key, value: p.count, label: pickName(locale, p.name, p.nameEn) }))} />
        </Panel>
        <Panel title={A.licenses}>
          <BarList
            label={A.licenses}
            items={r.licenses.byState.map((x) => ({
              key: x.key,
              value: x.count,
              label: <StatusPill tone={LICENSE_TONE[x.key]}>{t.license.statuses[x.key]}</StatusPill>,
            }))}
          />
        </Panel>
        <Panel title={A.newPerMonth}>
          <BarList label={A.newPerMonth} items={r.facilities.newPerMonth.map((m) => ({ key: m.key, value: m.count, label: month(m.key) }))} />
        </Panel>
        <Panel title={A.reportsByKind}>
          <BarList
            label={A.reportsByKind}
            emptyText={A.nothing}
            items={r.reports.byKind.map((k) => ({ key: k.key, value: k.count, label: t.report.kinds[k.key] }))}
          />
        </Panel>
      </div>

      <Panel title={A.top} description={A.topHint}>
        {r.activity.top.length === 0 ? (
          <p className="text-ink-muted">{A.noActivity}</p>
        ) : (
          <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
            <table className="w-full min-w-[480px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-ink-muted">
                  <th scope="col" className="py-2 text-start font-medium">{A.csv.name}</th>
                  <th scope="col" className="py-2 text-end font-medium">{A.views}</th>
                  <th scope="col" className="py-2 text-end font-medium">{A.calls}</th>
                  <th scope="col" className="py-2 text-end font-medium">{A.directions}</th>
                </tr>
              </thead>
              <tbody>
                {r.activity.top.map((f) => (
                  <tr key={f.id} className="border-b border-line last:border-0">
                    <th scope="row" className="py-2 text-start font-normal">
                      <span className="flex items-center gap-2">
                        <TypeIcon type={f.type} className="size-5 shrink-0" />
                        {pickName(locale, f.name, f.nameEn)}
                      </span>
                    </th>
                    <td className="py-2 text-end tabular-nums">{f.activity.view}</td>
                    <td className="py-2 text-end font-semibold tabular-nums">{f.activity.call}</td>
                    <td className="py-2 text-end font-semibold tabular-nums">{f.activity.directions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={A.expiringLicenses}>
          {r.licenses.expiring.length === 0 ? (
            <p className="text-ink-muted">{A.nothing}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {r.licenses.expiring.map((f) => (
                <li key={f.id} className="flex items-center justify-between gap-2 py-2.5">
                  <span className="font-medium">{pickName(locale, f.name, f.nameEn)}</span>
                  <span className="text-sm text-closing-text">{fmt(A.endsOn, { date: date(f.licenseExpiresOn ?? "") })}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={A.expiringSubscriptions}>
          {r.subscriptions.expiring.length === 0 ? (
            <p className="text-ink-muted">{A.nothing}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {r.subscriptions.expiring.map((x) => (
                <li key={x.facility.id} className="flex items-center justify-between gap-2 py-2.5">
                  <span className="font-medium">
                    {pickName(locale, x.facility.name, x.facility.nameEn)}
                    {x.plan && <span className="text-sm text-ink-muted"> · {pickName(locale, x.plan.name, x.plan.nameEn)}</span>}
                  </span>
                  <span className="text-sm text-closing-text">{fmt(A.endsOn, { date: date(x.endsAt) })}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title={A.export} description={A.exportHint} className="print:hidden">
        <div className="flex flex-wrap gap-2">
          <PrintButton label={A.print} />
          {(["facilities", "subscriptions", "requests"] as const).map((kind) => (
            <a
              key={kind}
              href={`/api/admin/export?kind=${kind}&lang=${locale}&days=${days}`}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-semibold shadow-xs hover:bg-muted"
            >
              <Download aria-hidden className="size-4" />
              {kind === "facilities" ? A.exportFacilities : kind === "subscriptions" ? A.exportSubscriptions : A.exportRequests}
            </a>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function Kpi({ icon, label, value, hint }: { icon: ReactNode; label: string; value: number | string; hint?: string }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-card border border-line bg-surface p-4 shadow-card sm:p-5">
      <span className="flex items-center gap-2 text-sm font-medium text-ink-muted">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary [&_svg]:size-4">{icon}</span>
        {label}
      </span>
      <span className="text-[1.75rem] leading-tight font-bold tabular-nums">
        {typeof value === "number" ? value.toLocaleString("en") : value}
      </span>
      {hint && <span className="text-xs text-ink-muted">{hint}</span>}
    </div>
  );
}
