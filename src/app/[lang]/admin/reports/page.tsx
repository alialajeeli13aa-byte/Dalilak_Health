import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { fmt, getDictionary, localeFrom, pickName } from "@/i18n";
import { PageHeader } from "@/components/dashboard/form-parts";
import { requireSuperAdmin } from "@/lib/auth";
import { getStore } from "@/lib/data/store";
import { AdminReports, type AdminReportRow } from "./admin-reports";

export async function generateMetadata({ params }: PageProps<"/[lang]/admin/reports">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).admin.reports.title };
}

export default async function AdminReportsPage() {
  await requireSuperAdmin();
  const { t, locale } = await getI18n();
  const s = getStore();
  const rows: AdminReportRow[] = s.reports
    .filter((r) => r.status === "open")
    .sort((a, b) => b.count - a.count || b.lastReportedAt.localeCompare(a.lastReportedAt))
    .flatMap((r) => {
      const f = s.facilities.find((x) => x.id === r.facilityId);
      if (!f) return [];
      return [
        {
          id: r.id,
          kind: r.kind,
          count: r.count,
          notes: r.notes,
          lastReportedAt: r.lastReportedAt,
          facilityId: f.id,
          facilityName: pickName(locale, f.name, f.nameEn),
          facilitySlug: f.slug,
        },
      ];
    });
  const resolvedCount = s.reports.filter((r) => r.status === "resolved").length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t.admin.reports.title} description={fmt(t.admin.reports.description, { n: resolvedCount })} />
      <AdminReports rows={rows} />
    </div>
  );
}
