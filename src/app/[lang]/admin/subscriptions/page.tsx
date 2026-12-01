import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { fmt, getDictionary, localeFrom, pickName } from "@/i18n";
import { PageHeader, Panel } from "@/components/dashboard/form-parts";
import { requireSuperAdmin } from "@/lib/auth";
import { getStore } from "@/lib/data/store";
import { toRequestInfo } from "@/lib/data/queries";
import { formatDate } from "@/lib/arabic";
import { cn } from "@/lib/utils";
import { RequestsReview, type PendingRequestRow } from "./requests-review";
import { CancelSubscriptionButton, SubscriptionForm } from "./subscription-form";

export async function generateMetadata({ params }: PageProps<"/[lang]/admin/subscriptions">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).admin.subscriptions.title };
}

export default async function AdminSubscriptions(props: PageProps<"/[lang]/admin/subscriptions">) {
  await requireSuperAdmin();
  const { t, locale } = await getI18n();
  const S = t.admin.subscriptions;
  const sp = await props.searchParams;
  const facilityFilter = typeof sp.facility === "string" ? sp.facility : "";
  const s = getStore();
  const now = new Date();

  const facilities = s.facilities
    .map((f) => ({ id: f.id, name: pickName(locale, f.name, f.nameEn) }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
  const plans = s.plans
    .filter((p) => p.key !== "free")
    .map((p) => ({ id: p.id, name: pickName(locale, p.name, p.nameEn), priceLyd: p.priceLyd }));
  const date = (iso: string) => formatDate(iso, undefined, locale);

  // طلبات الاشتراك التي تنتظر مراجعة الإيصال (الأقدم أولاً)
  const pendingRequests: PendingRequestRow[] = s.subscriptionRequests
    .filter((r) => r.status === "pending")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((r) => {
      const plan = s.plans.find((p) => p.id === r.planId);
      return {
        ...toRequestInfo(r),
        facilityName: facilities.find((f) => f.id === r.facilityId)?.name ?? "—",
        planName: plan ? pickName(locale, plan.name, plan.nameEn) : "—",
      };
    });

  const rows = s.subscriptions
    .filter((x) => !facilityFilter || x.facilityId === facilityFilter)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((x) => {
      const live = x.status === "active" && new Date(x.endsAt) > now && new Date(x.startsAt) <= now;
      const upcoming = x.status === "active" && new Date(x.startsAt) > now;
      const plan = s.plans.find((p) => p.id === x.planId);
      return {
        ...x,
        facility: facilities.find((f) => f.id === x.facilityId)?.name ?? "—",
        plan: plan ? pickName(locale, plan.name, plan.nameEn) : "—",
        label: live ? S.live : upcoming ? S.upcoming : x.status === "cancelled" ? S.cancelled : S.ended,
        tone: live ? "open" : upcoming ? "closing" : "closed",
        cancellable: live || upcoming,
      };
    });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={S.title} description={S.description} />
      <Panel title={t.requests.adminTitle} className={pendingRequests.length > 0 ? "border-closing/50" : undefined}>
        <RequestsReview rows={pendingRequests} />
      </Panel>
      <Panel title={S.activateTitle}>
        <SubscriptionForm facilities={facilities} plans={plans} defaultFacility={facilityFilter} />
      </Panel>

      <Panel title={facilityFilter ? fmt(S.ofFacility, { name: facilities.find((f) => f.id === facilityFilter)?.name ?? "" }) : S.all}>
        {rows.length === 0 ? (
          <p className="text-ink-muted">{S.none}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">{r.facility}</span>
                  <span className="text-sm text-ink-muted">
                    {r.plan} · {date(r.startsAt)} – {date(r.endsAt)}
                    {r.paymentRef ? fmt(S.ref, { ref: r.paymentRef }) : ""}
                  </span>
                </div>
                <span
                  className={cn(
                    "self-start rounded-full px-2 py-0.5 text-xs sm:self-center",
                    r.tone === "open" && "bg-open/15 text-open-text",
                    r.tone === "closing" && "bg-closing/15 text-closing-text",
                    r.tone === "closed" && "bg-muted text-closed-text",
                  )}
                >
                  {r.label}
                </span>
                {r.cancellable && <CancelSubscriptionButton id={r.id} />}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
