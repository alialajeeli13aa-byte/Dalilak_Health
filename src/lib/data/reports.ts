import "server-only";
import type { EventKind, LicenseState, ReportKind } from "@/types/domain";
import { FACILITY_TYPES, REPORT_KINDS, type FacilityType } from "@/lib/strings";
import { addDays, tripoliDate } from "@/lib/hours";
import { activeSubscription } from "@/lib/plans";
import { getStore } from "./store";
import { licenseStatus, planFor } from "./queries";

// تقارير المنصة لمدير المنصة: تُحسب من بيانات النظام نفسه (مقابل استعلامات تجميع في قاعدة البيانات لاحقاً)

export const REPORT_PERIODS = [7, 30, 90] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number];

const DAY_MS = 86_400_000;
/** نافذة «قريباً» لانتهاء التراخيص والاشتراكات */
const SOON_DAYS = 30;

type Counts = Record<EventKind, number>;
const emptyCounts = (): Counts => ({ view: 0, call: 0, directions: 0 });

export type FacilityRow = {
  id: string;
  slug: string;
  name: string;
  nameEn: string | null;
  type: FacilityType;
  city: string;
  cityEn: string;
  status: "pending" | "active" | "suspended";
  plan: string;
  planEn: string;
  planKey: string;
  license: LicenseState;
  licenseExpiresOn: string | null;
  phone: string | null;
  createdAt: string;
  activity: Counts;
};

export function platformReport(now: Date, days: ReportPeriod) {
  const s = getStore();
  const since = now.getTime() - days * DAY_MS;
  const today = tripoliDate(now);

  // النشاط في الفترة لكل منشأة
  const activityBy = new Map<string, Counts>();
  const totals = emptyCounts();
  const daily = new Map<string, Counts>();
  const dailyDays = Math.min(days, 30);
  for (let i = dailyDays - 1; i >= 0; i--) daily.set(addDays(today, -i), emptyCounts());
  for (const e of s.events) {
    const t = Date.parse(e.createdAt);
    if (t < since) continue;
    const c = activityBy.get(e.facilityId) ?? emptyCounts();
    c[e.kind]++;
    activityBy.set(e.facilityId, c);
    totals[e.kind]++;
    const bucket = daily.get(tripoliDate(new Date(t)));
    if (bucket) bucket[e.kind]++;
  }

  const rows: FacilityRow[] = s.facilities.map((f) => {
    const city = s.cities.find((c) => c.id === f.cityId);
    const plan = planFor(f.id, now);
    const lic = licenseStatus(f.id, now);
    return {
      id: f.id,
      slug: f.slug,
      name: f.name,
      nameEn: f.nameEn,
      type: f.type,
      city: city?.name ?? "",
      cityEn: city?.nameEn ?? "",
      status: f.status,
      plan: plan.name,
      planEn: plan.nameEn,
      planKey: plan.key,
      license: lic.state,
      licenseExpiresOn: lic.valid?.expiresOn ?? lic.latest?.expiresOn ?? null,
      phone: f.phones[0] ?? null,
      createdAt: f.createdAt,
      activity: activityBy.get(f.id) ?? emptyCounts(),
    };
  });

  const count = <K extends string>(keys: readonly K[], pick: (r: FacilityRow) => K) =>
    keys.map((key) => ({ key, count: rows.filter((r) => pick(r) === key).length }));

  // المنشآت الجديدة شهرياً (آخر 6 أشهر)
  const months: string[] = [];
  const d = new Date(`${today.slice(0, 7)}-15T12:00:00Z`);
  for (let i = 5; i >= 0; i--) {
    const m = new Date(d);
    m.setUTCMonth(m.getUTCMonth() - i);
    months.push(m.toISOString().slice(0, 7));
  }

  // الاشتراكات السارية والإيراد الشهري المتكرر
  const activePaid = s.facilities
    .map((f) => ({ f, sub: activeSubscription(f.id, s.subscriptions, now) }))
    .filter((x) => x.sub !== null);
  const monthlyRevenue = activePaid.reduce((sum, x) => sum + (s.plans.find((p) => p.id === x.sub?.planId)?.priceLyd ?? 0), 0);
  const approvedInPeriod = s.subscriptionRequests.filter(
    (r) => r.status === "approved" && r.reviewedAt && Date.parse(r.reviewedAt) >= since,
  );

  const soonLimit = addDays(today, SOON_DAYS);
  const licensesExpiring = rows
    .filter((r) => r.license === "approved" && r.licenseExpiresOn && r.licenseExpiresOn <= soonLimit)
    .sort((a, b) => (a.licenseExpiresOn ?? "").localeCompare(b.licenseExpiresOn ?? ""));
  const subscriptionsExpiring = activePaid
    .filter((x) => x.sub && x.sub.endsAt.slice(0, 10) <= soonLimit)
    .map((x) => ({ facility: x.f, plan: s.plans.find((p) => p.id === x.sub?.planId), endsAt: x.sub?.endsAt ?? "" }))
    .sort((a, b) => a.endsAt.localeCompare(b.endsAt));

  // البلاغات مدموجة بعدّاد: نجمع العدّاد لما وصل في الفترة (تقريب: آخر بلاغ داخل الفترة)
  const reportsInPeriod = s.reports.filter((r) => Date.parse(r.lastReportedAt) >= since);
  const sumCount = (list: typeof reportsInPeriod) => list.reduce((n, r) => n + r.count, 0);

  return {
    days,
    rows,
    facilities: {
      total: rows.length,
      active: rows.filter((r) => r.status === "active").length,
      pending: rows.filter((r) => r.status === "pending").length,
      suspended: rows.filter((r) => r.status === "suspended").length,
      byType: count(FACILITY_TYPES, (r) => r.type),
      byCity: s.cities
        .map((c) => ({ key: c.id, name: c.name, nameEn: c.nameEn, count: rows.filter((r) => r.city === c.name).length }))
        .filter((c) => c.count > 0)
        .sort((a, b) => b.count - a.count),
      newPerMonth: months.map((month) => ({ key: month, count: rows.filter((r) => r.createdAt.slice(0, 7) === month).length })),
    },
    licenses: {
      byState: count(["approved", "pending", "rejected", "expired", "missing"] as const satisfies readonly LicenseState[], (r) => r.license),
      expiring: licensesExpiring,
    },
    subscriptions: {
      byPlan: s.plans
        .slice()
        .sort((a, b) => a.priceLyd - b.priceLyd)
        .map((p) => ({ key: p.key, name: p.name, nameEn: p.nameEn, count: rows.filter((r) => r.planKey === p.key).length })),
      monthlyRevenue,
      revenueInPeriod: approvedInPeriod.reduce((sum, r) => sum + r.amountLyd, 0),
      approvedRequests: approvedInPeriod.length,
      pendingRequests: s.subscriptionRequests.filter((r) => r.status === "pending").length,
      expiring: subscriptionsExpiring,
    },
    activity: {
      totals,
      daily: [...daily.entries()].map(([date, c]) => ({ date, ...c })),
      top: rows
        .filter((r) => r.activity.view + r.activity.call + r.activity.directions > 0)
        .sort((a, b) => b.activity.call + b.activity.directions - (a.activity.call + a.activity.directions) || b.activity.view - a.activity.view)
        .slice(0, 10),
    },
    reports: {
      open: s.reports.filter((r) => r.status === "open").length,
      inPeriod: sumCount(reportsInPeriod),
      byKind: REPORT_KINDS.map((key: ReportKind) => ({ key, count: sumCount(reportsInPeriod.filter((r) => r.kind === key)) })),
    },
  };
}

export type PlatformReport = ReturnType<typeof platformReport>;
