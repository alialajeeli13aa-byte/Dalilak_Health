import { AlertCircle, Building2, CheckCircle2, CreditCard, Flag, Hourglass, PauseCircle, Receipt, ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { fmt, pickName } from "@/i18n";
import { PageHeader, Panel } from "@/components/dashboard/form-parts";
import { requireSuperAdmin } from "@/lib/auth";
import { getStore } from "@/lib/data/store";
import { licenseStatus } from "@/lib/data/queries";
import { formatDate } from "@/lib/arabic";
import { daysUntil, EXPIRY_WARNING_DAYS } from "@/lib/plans";

export default async function AdminHome() {
  await requireSuperAdmin();
  const { t, locale } = await getI18n();
  const O = t.admin.overview;
  const s = getStore();
  const now = new Date();
  const byStatus = (st: string) => s.facilities.filter((f) => f.status === st).length;
  const pending = s.facilities.filter((f) => f.status === "pending");
  const expiring = s.subscriptions
    .filter((x) => x.status === "active" && new Date(x.endsAt) > now && daysUntil(x.endsAt, now) <= EXPIRY_WARNING_DAYS)
    .map((x) => {
      const f = s.facilities.find((y) => y.id === x.facilityId);
      return { ...x, facility: f ? pickName(locale, f.name, f.nameEn) : "" };
    });
  const activeSubs = s.subscriptions.filter((x) => x.status === "active" && new Date(x.endsAt) > now).length;
  const openReports = s.reports.filter((r) => r.status === "open").length;
  const pendingLicenses = s.facilities.filter((f) => licenseStatus(f.id, now).state === "pending").length;
  const pendingRequests = s.subscriptionRequests.filter((r) => r.status === "pending").length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={O.title} />
      {/* ما يحتاج قراراً الآن */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <Tile
          label={t.license.pendingTile}
          value={pendingLicenses}
          href="/admin/facilities?license=pending"
          icon={<ShieldCheck aria-hidden />}
          tone={pendingLicenses > 0 ? "warn" : undefined}
        />
        <Tile
          label={t.requests.pendingTile}
          value={pendingRequests}
          href="/admin/subscriptions"
          icon={<Receipt aria-hidden />}
          tone={pendingRequests > 0 ? "warn" : undefined}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <Tile label={O.pending} value={byStatus("pending")} href="/admin/facilities?status=pending" icon={<Hourglass aria-hidden />} tone="warn" />
        <Tile label={O.active} value={byStatus("active")} href="/admin/facilities?status=active" icon={<CheckCircle2 aria-hidden />} />
        <Tile label={O.suspended} value={byStatus("suspended")} href="/admin/facilities?status=suspended" icon={<PauseCircle aria-hidden />} />
        <Tile label={O.activeSubs} value={activeSubs} href="/admin/subscriptions" icon={<CreditCard aria-hidden />} />
        <Tile label={O.openReports} value={openReports} href="/admin/reports" icon={<Flag aria-hidden />} tone={openReports > 0 ? "warn" : undefined} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={O.pendingTitle}>
          {pending.length === 0 ? (
            <p className="text-ink-muted">{O.noPending}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {pending.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <span className="flex items-center gap-2 font-medium">
                    <Building2 aria-hidden className="size-4 text-ink-muted" />
                    {pickName(locale, f.name, f.nameEn)}
                  </span>
                  <span className="text-sm text-ink-muted">{fmt(O.registeredOn, { date: formatDate(f.createdAt, undefined, locale) })}</span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/facilities?status=pending" className="self-start font-semibold text-primary hover:underline">
            {O.review}
          </Link>
        </Panel>

        <Panel title={fmt(O.expiringTitle, { n: EXPIRY_WARNING_DAYS })}>
          {expiring.length === 0 ? (
            <p className="text-ink-muted">{O.noExpiring}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {expiring.map((x) => (
                <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <span className="flex items-center gap-2 font-medium">
                    <AlertCircle aria-hidden className="size-4 text-closing" />
                    {x.facility}
                  </span>
                  <span className="text-sm text-closing-text">{fmt(O.endsOn, { date: formatDate(x.endsAt, undefined, locale) })}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

function Tile({
  label,
  value,
  href,
  icon,
  tone,
}: {
  label: string;
  value: number;
  href: string;
  icon: React.ReactNode;
  tone?: "warn";
}) {
  return (
    <Link
      href={href}
      className="flex flex-col gap-2 rounded-card border border-line bg-surface shadow-card p-4 transition-colors hover:border-primary/40 sm:p-5"
    >
      <span
        className={`grid size-9 place-items-center rounded-lg [&_svg]:size-[18px] ${
          tone === "warn" ? "bg-closing/12 text-closing-text" : "bg-primary-soft text-primary"
        }`}
      >
        {icon}
      </span>
      <span className="text-sm text-ink-muted">{label}</span>
      <span className="text-[1.75rem] leading-none font-bold tabular-nums">{value}</span>
    </Link>
  );
}
