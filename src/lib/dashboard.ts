import "server-only";
import { redirect } from "next/navigation";
import { getActiveFacility, managedFacilities, requireUser } from "@/lib/auth";
import { lang } from "next/root-params";
import { DEFAULT_LOCALE, isLocale, localizePath, type Locale } from "@/i18n/config";
import { getStore } from "@/lib/data/store";
import { planFor } from "@/lib/data/queries";
import { activeSubscription } from "@/lib/plans";

/** سياق كل صفحات لوحة المنشأة: المستخدم + المنشأة الحالية + الباقة الفعّالة */
export async function getDashboardContext(next = "/dashboard") {
  const user = await requireUser(next);
  const facility = await getActiveFacility(user);
  if (!facility) redirect(localizePath(await getLocaleSafe(), user.isSuperAdmin ? "/admin/facilities" : "/register"));

  const now = new Date();
  const store = getStore();
  return {
    user,
    facility: { ...facility, phones: [...facility.phones] },
    plan: planFor(facility.id, now),
    subscription: activeSubscription(facility.id, store.subscriptions, now),
    facilities: managedFacilities(user).map((f) => ({ id: f.id, name: f.name })),
    now,
  };
}

export type DashboardContext = Awaited<ReturnType<typeof getDashboardContext>>;

async function getLocaleSafe(): Promise<Locale> {
  try {
    const value = await lang();
    return isLocale(value) ? value : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}
