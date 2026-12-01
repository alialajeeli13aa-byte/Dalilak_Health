import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { getDictionary, localeFrom } from "@/i18n";
import { AppShell } from "@/components/dashboard/app-shell";
import type { NavItem } from "@/components/dashboard/dashboard-nav";

export async function generateMetadata({ params }: LayoutProps<"/[lang]/admin">): Promise<Metadata> {
  const t = getDictionary(localeFrom((await params).lang));
  return { title: { default: t.admin.title, template: `%s | ${t.admin.title}` }, robots: { index: false } };
}

export default async function AdminLayout({ children }: LayoutProps<"/[lang]/admin">) {
  const { t } = await getI18n();
  const N = t.admin.nav;
  const nav: NavItem[] = [
    { href: "/admin", label: N.overview, icon: "LayoutDashboard" },
    { href: "/admin/analytics", label: N.analytics, icon: "BarChart3" },
    { href: "/admin/facilities", label: N.facilities, icon: "Building2" },
    { href: "/admin/reports", label: N.reports, icon: "Flag" },
    { href: "/admin/subscriptions", label: N.subscriptions, icon: "CreditCard" },
    { href: "/admin/payments", label: N.payments, icon: "Wallet" },
    { href: "/admin/plans", label: N.plans, icon: "Package" },
    { href: "/admin/services", label: N.services, icon: "ListChecks" },
    { href: "/admin/specialties", label: N.specialties, icon: "Stethoscope" },
    { href: "/admin/cities", label: N.cities, icon: "MapPinned" },
  ];
  return (
    <AppShell title={t.admin.title} nav={nav} navLabel={t.admin.navLabel}>
      {children}
    </AppShell>
  );
}
