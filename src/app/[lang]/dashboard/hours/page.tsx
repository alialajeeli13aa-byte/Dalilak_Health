import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { getDictionary, localeFrom } from "@/i18n";
import { PageHeader } from "@/components/dashboard/form-parts";
import { getDashboardContext } from "@/lib/dashboard";
import { getStore } from "@/lib/data/store";
import { groupByDay } from "@/lib/hours";
import type { HoursInput } from "@/lib/validation";
import { HoursForm } from "./hours-form";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/hours">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).dashboard.hours.title };
}

export default async function HoursPage() {
  const [{ t }, { facility }] = await Promise.all([getI18n(), getDashboardContext("/dashboard/hours")]);
  const hours = getStore().hours.get(facility.id) ?? [];
  const byDay = groupByDay(hours);

  const initial: HoursInput = {
    is24_7: facility.is24_7,
    days: byDay.map((periods, day) => {
      const open = periods.filter((p) => !p.isClosed);
      return {
        day,
        // اليوم الذي لا توجد له بيانات يُعدّ مغلقاً حتى تحدده المنشأة
        closed: open.length === 0,
        periods: open.map((p) => ({ opensAt: p.opensAt.slice(0, 5), closesAt: p.closesAt.slice(0, 5) })),
      };
    }),
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t.dashboard.hours.title} description={t.dashboard.hours.description} />
      <HoursForm initial={initial} />
    </div>
  );
}
