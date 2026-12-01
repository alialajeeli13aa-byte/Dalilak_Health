import type { Plan, PlanFeatures, Subscription } from "@/types/domain";

export const FREE_FEATURES: PlanFeatures = {
  doctors: false,
  max_doctors: 0,
  gallery: false,
  max_photos: 0,
  featured: false,
  analytics: false,
};

/** أيام التنبيه قبل انتهاء الاشتراك */
export const EXPIRY_WARNING_DAYS = 7;

export function activeSubscription(
  facilityId: string,
  subscriptions: Subscription[],
  now: Date,
): Subscription | null {
  const t = now.getTime();
  return (
    subscriptions
      .filter(
        (s) =>
          s.facilityId === facilityId &&
          s.status === "active" &&
          new Date(s.startsAt).getTime() <= t &&
          t < new Date(s.endsAt).getTime(),
      )
      .sort((a, b) => b.endsAt.localeCompare(a.endsAt))[0] ?? null
  );
}

/** الباقة الفعّالة، أو المجانية إذا لم يوجد اشتراك ساري (مقابل current_plan في قاعدة البيانات) */
export function currentPlan(
  facilityId: string,
  subscriptions: Subscription[],
  plans: Plan[],
  now: Date,
): Plan {
  const sub = activeSubscription(facilityId, subscriptions, now);
  const plan = sub ? plans.find((p) => p.id === sub.planId) : undefined;
  return plan ?? freePlan(plans);
}

export function freePlan(plans: Plan[]): Plan {
  return (
    plans.find((p) => p.key === "free") ?? {
      id: "free",
      key: "free",
      name: "المجانية",
      nameEn: "Free",
      priceLyd: 0,
      features: FREE_FEATURES,
    }
  );
}

export function daysUntil(date: string, now: Date): number {
  return Math.ceil((new Date(date).getTime() - now.getTime()) / 86_400_000);
}

/** أدنى باقة تفتح الميزة — لرسائل الترقية */
export function upgradeTarget(feature: keyof PlanFeatures, plans: Plan[]): Plan | undefined {
  return [...plans]
    .sort((a, b) => a.priceLyd - b.priceLyd)
    .find((p) => Boolean(p.features[feature]));
}
