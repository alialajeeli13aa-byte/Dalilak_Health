import { CheckCircle2 } from "lucide-react";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { LanguageSwitch } from "@/components/layout/language-switch";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme";
import { Illustration } from "@/components/layout/illustration";

/** صفحات الدخول والتسجيل: النموذج في جهة، وتعريف بالمنصة في الجهة الأخرى (الشاشات الكبيرة) */
export default async function AuthLayout({ children }: LayoutProps<"/[lang]">) {
  const { t } = await getI18n();
  return (
    <div className="grid min-h-dvh flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
      <div className="flex flex-col">
        <header className="flex items-center gap-2 px-4 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5 rounded-lg font-bold">
            <Logo className="size-9" />
            {t.meta.siteName}
          </Link>
          <div className="ms-auto flex items-center gap-1">
            <LanguageSwitch />
            <ThemeToggle />
          </div>
        </header>
        <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 pt-4 pb-12">
          {children}
        </main>
      </div>

      <aside className="hero-surface relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-center lg:px-14">
        <div className="relative flex max-w-md flex-col gap-8">
          <h2 className="text-[2.25rem] leading-tight font-bold">{t.auth.brandHeading}</h2>
          <ul className="flex flex-col gap-4">
            {t.auth.brandPoints.map((point) => (
              <li key={point} className="flex items-start gap-3 text-lg">
                <CheckCircle2 aria-hidden className="mt-1 size-5 shrink-0 opacity-80" />
                {point}
              </li>
            ))}
          </ul>
          <Illustration name="welcome-facilities" className="w-full max-w-sm" />
        </div>
      </aside>
    </div>
  );
}
