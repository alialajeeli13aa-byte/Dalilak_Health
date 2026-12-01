import { Suspense, type ReactNode } from "react";
import { ExternalLink, LogOut, Shield, Store } from "lucide-react";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LanguageSwitch } from "@/components/layout/language-switch";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme";
import { logoutAction } from "@/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { AccountDialog } from "./account-dialog";
import { DashboardNav, type NavItem, type NavOrientation } from "./dashboard-nav";

/**
 * هيكل مشترك بين لوحة المنشأة ولوحة الإدارة:
 * عمود جانبي ثابت في الشاشات الكبيرة، ورأس مع شريط أقسام أفقي في الهاتف.
 */
export async function AppShell({
  title,
  nav,
  navLabel,
  renderNav,
  children,
}: {
  title: string;
  nav: NavItem[];
  navLabel: string;
  /** قائمة مخصّصة (مثلاً حسب نوع المنشأة) بدل القائمة الثابتة */
  renderNav?: (orientation: NavOrientation) => ReactNode;
  children: ReactNode;
}) {
  const { t, locale } = await getI18n();
  const navFor = (orientation: NavOrientation) =>
    renderNav ? renderNav(orientation) : <DashboardNav items={nav} label={navLabel} orientation={orientation} />;
  const logout = logoutAction.bind(null, locale);

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[272px_minmax(0,1fr)] print:block!">
      {/* العمود الجانبي (الشاشات الكبيرة) */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-e border-line bg-surface md:flex print:hidden!">
        <div className="hero-surface flex items-center gap-2.5 px-5 py-5">
          <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-lg" aria-label={`${t.meta.siteName} — ${t.nav.map}`}>
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white shadow-sm">
              <Logo className="size-7" />
            </span>
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="truncate font-bold">{t.meta.siteName}</span>
              <span className="truncate text-xs text-white/75">{title}</span>
            </span>
          </Link>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">{navFor("vertical")}</div>
        <div className="flex flex-col gap-3 border-t border-line p-4">
          <Suspense fallback={<Skeleton className="h-12 w-full" />}>
            <UserCard />
          </Suspense>
          <div className="flex items-center gap-1">
            <LanguageSwitch className="flex-1 justify-center" />
            <ThemeToggle />
            <Suspense fallback={null}>
              <AccountButton />
            </Suspense>
            <form action={logout}>
              <Button type="submit" variant="ghost" size="icon" aria-label={t.dashboard.logout} title={t.dashboard.logout}>
                <LogOut aria-hidden className="rtl:-scale-x-100" />
              </Button>
            </form>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* رأس الهاتف */}
        <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur-md md:hidden print:hidden!">
          <div className="flex h-14 items-center gap-2 px-4">
            <Link href="/" className="shrink-0 rounded-lg" aria-label={`${t.meta.siteName} — ${t.nav.map}`}>
              <Logo className="size-8" />
            </Link>
            <span className="truncate font-semibold">{title}</span>
            <div className="ms-auto flex items-center">
              <LanguageSwitch iconOnly className="w-10 justify-center px-0" />
              <ThemeToggle />
              <Suspense fallback={null}>
                <AccountButton />
              </Suspense>
              <form action={logout}>
                <Button type="submit" variant="ghost" size="icon" aria-label={t.dashboard.logout}>
                  <LogOut aria-hidden className="rtl:-scale-x-100" />
                </Button>
              </form>
            </div>
          </div>
          <div className="px-4 pb-2">{navFor("horizontal")}</div>
        </header>

        {/* شريط علوي (الشاشات الكبيرة): روابط سريعة */}
        <div className="hidden h-14 items-center justify-end gap-1 border-b border-line bg-surface/60 px-8 md:flex print:hidden!">
          <Suspense fallback={null}>
            <AdminSwitch />
          </Suspense>
        </div>

        <main id="main" className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

/** «حسابي»: يحتاج بيانات المستخدم الحالية */
async function AccountButton() {
  const user = await getCurrentUser();
  if (!user) return null;
  return <AccountDialog email={user.email} initial={{ fullName: user.fullName, phone: user.phone ?? "" }} />;
}

async function UserCard() {
  const user = await getCurrentUser();
  if (!user) return null;
  const initial = user.fullName.trim().charAt(0) || "؟";
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft font-semibold text-primary">
        {initial}
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate text-sm font-semibold">{user.fullName}</span>
        <span className="truncate text-xs text-ink-muted" dir="ltr">
          {user.email}
        </span>
      </span>
    </div>
  );
}

/** مدير المنصة يتنقّل بين الإدارة ولوحة المنشأة */
async function AdminSwitch() {
  const [{ t }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  return (
    <>
      {user?.isSuperAdmin && (
        <>
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin">
              <Shield aria-hidden /> {t.dashboard.adminLink}
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard">
              <Store aria-hidden /> {t.dashboard.facilityLink}
            </Link>
          </Button>
        </>
      )}
      <Button asChild variant="ghost" size="sm">
        <Link href="/">
          <ExternalLink aria-hidden /> {t.nav.map}
        </Link>
      </Button>
    </>
  );
}
