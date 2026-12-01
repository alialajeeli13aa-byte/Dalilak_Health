import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { getDictionary, localeFrom } from "@/i18n";
import { PageHeader } from "@/components/dashboard/form-parts";
import { requireSuperAdmin } from "@/lib/auth";
import { getStore } from "@/lib/data/store";
import { PlanForm } from "./plan-form";

export async function generateMetadata({ params }: PageProps<"/[lang]/admin/plans">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).admin.plans.title };
}

export default async function AdminPlans() {
  await requireSuperAdmin();
  const { t } = await getI18n();
  const plans = [...getStore().plans].sort((a, b) => a.priceLyd - b.priceLyd);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t.admin.plans.title} description={t.admin.plans.description} />
      <div className="grid gap-4 lg:grid-cols-3">
        {plans.map((p) => (
          <PlanForm key={p.id} plan={p} />
        ))}
      </div>
    </div>
  );
}
