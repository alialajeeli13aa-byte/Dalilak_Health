import type { Metadata } from "next";
import { Suspense } from "react";
import { getI18n } from "@/i18n/server";
import { getDictionary, localeFrom, type Dictionary } from "@/i18n";
import { AppShell } from "@/components/dashboard/app-shell";
import { DashboardNav, type NavItem, type NavOrientation } from "@/components/dashboard/dashboard-nav";
import { getActiveFacility, getCurrentUser } from "@/lib/auth";

export async function generateMetadata({ params }: LayoutProps<"/[lang]/dashboard">): Promise<Metadata> {
  const t = getDictionary(localeFrom((await params).lang));
  return { title: { default: t.dashboard.title, template: `%s | ${t.dashboard.title}` }, robots: { index: false } };
}

type NavKey = keyof Dictionary["dashboard"]["nav"];
const item = (href: string, key: NavKey, icon: NavItem["icon"]) => ({ href, key, icon });

const BASE = [
  item("/dashboard", "home", "LayoutDashboard"),
  item("/dashboard/profile", "profile", "Store"),
  item("/dashboard/license", "license", "ShieldCheck"),
  item("/dashboard/hours", "hours", "Clock"),
];
const DOCTORS = [item("/dashboard/doctors", "doctors", "Stethoscope"), item("/dashboard/visits", "visits", "Plane")];
const PHARMACY = [item("/dashboard/duties", "duties", "Moon")];
const REST = [
  item("/dashboard/services", "services", "ListChecks"),
  item("/dashboard/gallery", "gallery", "Images"),
  item("/dashboard/subscription", "subscription", "CreditCard"),
  item("/dashboard/stats", "stats", "BarChart3"),
];

function label(t: Dictionary, items: ReturnType<typeof item>[]): NavItem[] {
  return items.map(({ href, key, icon }) => ({ href, label: t.dashboard.nav[key], icon }));
}

/** القائمة حسب نوع المنشأة: الصيدلية فيها المناوبات إضافةً إلى الأطباء */
async function FacilityNav({ orientation }: { orientation: NavOrientation }) {
  const [{ t }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  const facility = user ? await getActiveFacility(user) : null;
  const items = label(t, [...BASE, ...(facility?.type === "pharmacy" ? PHARMACY : []), ...DOCTORS, ...REST]);
  return <DashboardNav items={items} label={t.dashboard.navLabel} orientation={orientation} />;
}

export default async function DashboardLayout({ children }: LayoutProps<"/[lang]/dashboard">) {
  const { t } = await getI18n();
  const fallback = label(t, [...BASE, ...DOCTORS, ...REST]);
  return (
    <AppShell
      title={t.dashboard.title}
      nav={fallback}
      navLabel={t.dashboard.navLabel}
      renderNav={(orientation) => (
        <Suspense fallback={<DashboardNav items={fallback} label={t.dashboard.navLabel} orientation={orientation} />}>
          <FacilityNav orientation={orientation} />
        </Suspense>
      )}
    >
      {children}
    </AppShell>
  );
}
