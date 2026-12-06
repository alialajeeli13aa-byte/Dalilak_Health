import { Lock } from "lucide-react";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { fmt } from "@/i18n/config";
import { Button } from "@/components/ui/button";

/** الميزة مقفلة في الباقة الحالية — القيد الحقيقي في الخادم، وهذا للعرض فقط */
export async function LockedFeature({ feature, planName }: { feature: string; planName: string | undefined }) {
  const { t } = await getI18n();
  return (
    <div className="flex flex-col items-start gap-3 rounded-card border border-line bg-surface shadow-card p-6">
      <span className="flex size-11 items-center justify-center rounded-full bg-muted text-ink-muted">
        <Lock aria-hidden className="size-5" />
      </span>
      <h2 className="text-lg font-semibold">{fmt(t.dashboard.locked.title, { feature })}</h2>
      <p className="text-ink-muted">
        {planName ? fmt(t.dashboard.locked.upgradeTo, { plan: planName }) : t.dashboard.locked.upgrade} {t.dashboard.locked.kept}
      </p>
      <Button asChild>
        <Link href="/dashboard/subscription">{t.dashboard.locked.viewPlans}</Link>
      </Button>
    </div>
  );
}
