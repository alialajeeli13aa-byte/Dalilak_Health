import { getDictionary, localeFrom, pickName } from "@/i18n";
import { getCurrentUser } from "@/lib/auth";
import { platformReport, REPORT_PERIODS, type ReportPeriod } from "@/lib/data/reports";
import { getStore } from "@/lib/data/store";
import { tripoliDate } from "@/lib/hours";

// تصدير تقارير المنصة إلى CSV يفتحه Excel (مع BOM حتى تظهر العربية صحيحة). لمدير المنصة فقط.

const cell = (v: string | number | null | undefined) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (rows: (string | number | null | undefined)[][]) => "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
const day = (iso: string | null | undefined) => (iso ? tripoliDate(new Date(iso)) : "");

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user?.isSuperAdmin) return new Response("Forbidden", { status: 403 });

  const url = new URL(request.url);
  const locale = localeFrom(url.searchParams.get("lang") ?? "ar");
  const t = getDictionary(locale);
  const C = t.admin.analytics.csv;
  const kind = url.searchParams.get("kind");
  const requested = Number(url.searchParams.get("days") ?? 30);
  const days: ReportPeriod = (REPORT_PERIODS as readonly number[]).includes(requested) ? (requested as ReportPeriod) : 30;
  const now = new Date();
  const s = getStore();
  const facilityName = (id: string) => {
    const f = s.facilities.find((x) => x.id === id);
    return f ? pickName(locale, f.name, f.nameEn) : id;
  };
  const planName = (id: string) => {
    const p = s.plans.find((x) => x.id === id);
    return p ? pickName(locale, p.name, p.nameEn) : id;
  };

  let rows: (string | number | null | undefined)[][];
  if (kind === "facilities") {
    const r = platformReport(now, days);
    rows = [
      [C.name, C.type, C.city, C.status, C.plan, C.license, C.licenseExpires, C.phone, C.created, `${C.views} (${days})`, `${C.calls} (${days})`, `${C.directions} (${days})`],
      ...r.rows.map((f) => [
        pickName(locale, f.name, f.nameEn),
        t.types[f.type],
        pickName(locale, f.city, f.cityEn),
        t.admin.facilities.statuses[f.status],
        pickName(locale, f.plan, f.planEn),
        t.license.statuses[f.license],
        f.licenseExpiresOn,
        f.phone,
        day(f.createdAt),
        f.activity.view,
        f.activity.call,
        f.activity.directions,
      ]),
    ];
  } else if (kind === "subscriptions") {
    const S = t.admin.subscriptions;
    rows = [
      [C.name, C.plan, C.starts, C.ends, C.subStatus, C.ref],
      ...s.subscriptions
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((x) => {
          const live = x.status === "active" && Date.parse(x.startsAt) <= now.getTime() && Date.parse(x.endsAt) > now.getTime();
          const upcoming = x.status === "active" && Date.parse(x.startsAt) > now.getTime();
          const status = live ? S.live : upcoming ? S.upcoming : x.status === "cancelled" ? S.cancelled : S.ended;
          return [facilityName(x.facilityId), planName(x.planId), day(x.startsAt), day(x.endsAt), status, x.paymentRef];
        }),
    ];
  } else if (kind === "requests") {
    rows = [
      [C.name, C.plan, C.months, C.amount, C.ref, C.decision, C.requested, C.reviewed],
      ...s.subscriptionRequests
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((r) => [facilityName(r.facilityId), planName(r.planId), r.months, r.amountLyd, r.paymentRef, t.requests.statuses[r.status], day(r.createdAt), day(r.reviewedAt)]),
    ];
  } else {
    return new Response("Unknown report", { status: 400 });
  }

  return new Response(csv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="dalilak-${kind}-${tripoliDate(now)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
