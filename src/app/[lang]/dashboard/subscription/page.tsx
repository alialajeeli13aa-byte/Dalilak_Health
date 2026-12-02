import type { Metadata } from "next";
import { Check, Minus } from "lucide-react";
import type { PlanFeatures } from "@/types/domain";
import type { Dictionary } from "@/i18n";
import { getI18n } from "@/i18n/server";
import { fmt, getDictionary, localeFrom, pickName, plural } from "@/i18n";
import { PageHeader, Panel } from "@/components/dashboard/form-parts";
import { getDashboardContext } from "@/lib/dashboard";
import { facilityRequests, paymentConfigured } from "@/lib/data/queries";
import { getStore } from "@/lib/data/store";
import { formatDate } from "@/lib/arabic";
import { daysUntil, EXPIRY_WARNING_DAYS } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { SubscriptionRequestForm } from "./request-form";
import { RequestsList } from "./requests-list";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/subscription">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).dashboard.subscription.title };
}

type RowKey = keyof Dictionary["dashboard"]["subscription"]["rows"];
const ROWS: { key: RowKey; has: (f: PlanFeatures) => boolean | number }[] = [
  { key: "basics", has: () => true },
  { key: "details", has: () => true },
  { key: "doctors", has: (f) => (f.doctors ? f.max_doctors : false) },
  { key: "gallery", has: (f) => (f.gallery ? f.max_photos : false) },

  { key: "featured", has: (f) => f.featured },
  { key: "analytics", has: (f) => f.analytics },
];

export default async function SubscriptionPage() {
  const [{ t, locale }, { facility, plan, subscription, now }] = await Promise.all([
    getI18n(),
    getDashboardContext("/dashboard/subscription"),
  ]);
  const S = t.dashboard.subscription;
  const store = getStore();
  const plans = [...store.plans].sort((a, b) => a.priceLyd - b.priceLyd);
  const history = store.subscriptions
    .filter((s) => s.facilityId === facility.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const remaining = subscription ? daysUntil(subscription.endsAt, now) : null;
  const date = (iso: string) => formatDate(iso, undefined, locale);
  const requests = facilityRequests(facility.id);
  const hasPending = requests.some((r) => r.status === "pending");
  const planNames = Object.fromEntries(store.plans.map((p) => [p.id, pickName(locale, p.name, p.nameEn)]));
  const paidPlans = plans
    .filter((p) => p.key !== "free")
    .map((p) => ({ id: p.id, name: pickName(locale, p.name, p.nameEn), priceLyd: p.priceLyd, current: p.id === plan.id }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={S.title} />

      <section className="flex flex-col gap-2 rounded-card border border-primary/25 bg-primary-soft p-5 md:p-6">
        <p className="text-sm font-medium text-primary">{S.current}</p>
        <p className="text-[1.75rem] leading-tight font-bold">{pickName(locale, plan.name, plan.nameEn)}</p>
        {subscription ? (
          <p className={cn(remaining !== null && remaining <= EXPIRY_WARNING_DAYS ? "font-semibold text-closing-text" : "text-ink-muted")}>
            {fmt(S.valid, { from: date(subscription.startsAt), to: date(subscription.endsAt), left: plural(locale, remaining ?? 0, S.remaining) })}
          </p>
        ) : (
          <p className="text-ink-muted">{S.freeBody}</p>
        )}
      </section>

      <Panel title={S.compare}>
        {/* الهاتف: بطاقة لكل باقة تحت بعضها (الجدول كان يُقصّ من الجانب). الباقة الحالية = «أنت هنا» */}
        <ul className="flex flex-col gap-3 md:hidden">
          {plans.map((p) => {
            const current = p.id === plan.id;
            return (
              <li key={p.id} className={cn("rounded-lg border p-4", current ? "border-2 border-ink bg-signal-soft" : "border-line")}>
                <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="text-lg font-bold">{pickName(locale, p.name, p.nameEn)}</span>
                  <span className="text-sm text-ink-muted">{p.priceLyd === 0 ? S.free : fmt(S.perMonth, { n: p.priceLyd })}</span>
                </p>
                {current && <p className="text-sm font-bold">{S.current}</p>}
                <ul className="mt-3 flex flex-col gap-2 text-sm">
                  {ROWS.map((row) => {
                    const v = row.has(p.features);
                    return (
                      <li key={row.key} className={cn("flex items-start gap-2", v === false && "text-ink-muted")}>
                        {v === false ? (
                          <Minus aria-label={S.unavailable} className="mt-0.5 size-4 shrink-0" />
                        ) : (
                          <Check aria-label={S.available} className="mt-0.5 size-4 shrink-0 text-open" />
                        )}
                        <span>
                          {S.rows[row.key]}
                          {typeof v === "number" && ` (${fmt(S.upTo, { n: v })})`}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>
        <div className="hidden md:block">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">{S.compare}</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="py-3 text-start font-medium text-ink-muted">
                  {S.feature}
                </th>
                {plans.map((p) => (
                  <th key={p.id} scope="col" className={cn("px-2 py-3 text-center", p.id === plan.id && "rounded-t-lg bg-signal-soft")}>
                    <span className="block text-base font-semibold">{pickName(locale, p.name, p.nameEn)}</span>
                    <span className="block font-normal text-ink-muted">{p.priceLyd === 0 ? S.free : fmt(S.perMonth, { n: p.priceLyd })}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.key} className="border-b border-line last:border-0">
                  <th scope="row" className="py-3 text-start font-normal">
                    {S.rows[row.key]}
                  </th>
                  {plans.map((p) => {
                    const v = row.has(p.features);
                    return (
                      <td key={p.id} className={cn("px-2 py-3 text-center", p.id === plan.id && "bg-signal-soft")}>
                        {v === false ? (
                          <Minus aria-label={S.unavailable} className="mx-auto size-4 text-ink-muted" />
                        ) : typeof v === "number" ? (
                          fmt(S.upTo, { n: v })
                        ) : (
                          <Check aria-label={S.available} className="mx-auto size-5 text-open" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title={t.requests.title} description={t.requests.intro}>
        {hasPending ? (
          <p className="rounded-lg bg-closing/10 p-3 text-closing-text">{t.requests.pendingExists}</p>
        ) : paymentConfigured() ? (
          <SubscriptionRequestForm plans={paidPlans} payment={store.paymentSettings} />
        ) : (
          <p className="rounded-lg bg-muted p-3 text-ink-muted">{t.requests.notConfigured}</p>
        )}
        <p className="text-sm text-ink-muted">{S.expiryNote}</p>
      </Panel>

      {requests.length > 0 && (
        <Panel title={t.requests.history}>
          <RequestsList requests={requests} planNames={planNames} />
        </Panel>
      )}

      {history.length > 0 && (
        <Panel title={S.history}>
          <ul className="flex flex-col divide-y divide-line">
            {history.map((s) => {
              const p = store.plans.find((x) => x.id === s.planId);
              const label =
                s.status === "active" ? (new Date(s.endsAt) < now ? S.statusEnded : S.statusActive) : s.status === "expired" ? S.statusEnded : S.statusCancelled;
              return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <span className="font-medium">{p ? pickName(locale, p.name, p.nameEn) : ""}</span>
                  <span className="text-ink-muted">
                    {date(s.startsAt)} – {date(s.endsAt)}
                  </span>
                  <span className="rounded bg-muted px-2.5 py-0.5 text-sm">{label}</span>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
    </div>
  );
}
