import type { Metadata } from "next";
import { ChevronDown, Eye, Navigation, Phone } from "lucide-react";
import type { EventKind } from "@/types/domain";
import { getI18n } from "@/i18n/server";
import { fmt, getDictionary, localeFrom, pickName } from "@/i18n";
import { PageHeader, Panel } from "@/components/dashboard/form-parts";
import { LockedFeature } from "@/components/dashboard/locked-feature";
import { getDashboardContext } from "@/lib/dashboard";
import { getStore } from "@/lib/data/store";
import { formatDate } from "@/lib/arabic";
import { upgradeTarget } from "@/lib/plans";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/stats">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).dashboard.stats.title };
}

const KINDS: { kind: EventKind; key: "views" | "calls" | "directions"; icon: typeof Eye }[] = [
  { kind: "view", key: "views", icon: Eye },
  { kind: "call", key: "calls", icon: Phone },
  { kind: "directions", key: "directions", icon: Navigation },
];

const DAY_MS = 86_400_000;

export default async function StatsPage() {
  const [{ t, locale }, { facility, plan, now }] = await Promise.all([getI18n(), getDashboardContext("/dashboard/stats")]);
  const S = t.dashboard.stats;
  const store = getStore();

  // مقابل سياسة RLS: القراءة لأصحاب المنشأة فقط إذا كانت الباقة تتضمن الإحصائيات
  if (!plan.features.analytics) {
    const target = upgradeTarget("analytics", store.plans);
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title={S.title} />
        <LockedFeature feature={t.dashboard.locked.features.stats} planName={target && pickName(locale, target.name, target.nameEn)} />
      </div>
    );
  }

  const events = store.events.filter((e) => e.facilityId === facility.id);
  const since = (days: number) => now.getTime() - days * DAY_MS;
  const count = (kind: EventKind, days: number) =>
    events.filter((e) => e.kind === kind && new Date(e.createdAt).getTime() >= since(days)).length;

  const daily = Array.from({ length: 14 }, (_, i) => {
    const end = now.getTime() - i * DAY_MS;
    const start = end - DAY_MS;
    const inDay = events.filter((e) => {
      const time = new Date(e.createdAt).getTime();
      return time > start && time <= end;
    });
    return {
      date: new Date(end),
      view: inDay.filter((e) => e.kind === "view").length,
      call: inDay.filter((e) => e.kind === "call").length,
      directions: inDay.filter((e) => e.kind === "directions").length,
    };
  });
  const maxViews = Math.max(1, ...daily.map((d) => d.view));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={S.title} description={S.description} />

      <div className="grid gap-4 sm:grid-cols-3">
        {KINDS.map(({ kind, key, icon: Icon }) => (
          <div key={kind} className="flex flex-col gap-1 rounded-card border border-line bg-surface shadow-card p-5">
            <span className="flex items-center gap-2 text-sm font-medium text-ink-muted">
              <span className="grid size-8 place-items-center rounded-lg bg-primary-soft text-primary">
                <Icon aria-hidden className="size-4" />
              </span>
              {S[key]}
            </span>
            <span className="mt-2 text-[2.25rem] leading-none font-bold tabular-nums">{count(kind, 30)}</span>
            <span className="text-sm text-ink-muted">{fmt(S.last30, { n: count(kind, 7) })}</span>
          </div>
        ))}
      </div>

      <Panel title={S.last14}>
        {/* شريط المشاهدات اليومية (الأحدث في النهاية) */}
        <div className="flex h-32 items-end gap-1.5" aria-hidden>
          {[...daily].reverse().map((d) => (
            <div key={d.date.toISOString()} className="flex h-full flex-1 flex-col justify-end">
              <div
                className="min-h-1 rounded-t-md bg-primary/80"
                style={{ height: `${(d.view / maxViews) * 100}%` }}
                title={`${formatDate(d.date, { day: "numeric", month: "short" }, locale)}: ${d.view}`}
              />
            </div>
          ))}
        </div>
        {/* الجدول يكرّر الرسم بالأرقام: مطويّ افتراضياً حتى لا يطيل الصفحة في الهاتف (14 سطراً) */}
        <details className="group">
          <summary className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
            <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
            {S.showTable}
          </summary>
        <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
          <table className="w-full min-w-[420px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-ink-muted">
                <th scope="col" className="py-2 text-start font-medium">
                  {S.day}
                </th>
                {KINDS.map((k) => (
                  <th key={k.kind} scope="col" className="py-2 text-end font-medium">
                    {S[k.key]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {daily.map((d) => (
                <tr key={d.date.toISOString()} className="border-b border-line last:border-0">
                  <th scope="row" className="py-2 text-start font-normal">
                    {formatDate(d.date, { weekday: "short", day: "numeric", month: "short" }, locale)}
                  </th>
                  <td className="py-2 text-end tabular-nums">{d.view}</td>
                  <td className="py-2 text-end tabular-nums">{d.call}</td>
                  <td className="py-2 text-end tabular-nums">{d.directions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </details>
      </Panel>
    </div>
  );
}
