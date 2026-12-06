import type { Metadata } from "next";
import { Suspense } from "react";
import { Building2, Map as MapIcon, ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { getDictionary, localeFrom } from "@/i18n";
import { LanguageSwitch } from "@/components/layout/language-switch";
import { Globe } from "@/components/layout/globe";
import { IconCard } from "@/components/layout/icon-card";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme";
import { LoginForm } from "./login-form";

export async function generateMetadata({ params }: PageProps<"/[lang]/login">): Promise<Metadata> {
  const t = getDictionary(localeFrom((await params).lang));
  return { title: t.auth.loginTitle, robots: { index: false } };
}

/**
 * الدخول على لوح الإرشاد: الشاشة كلها داكنة، والنموذج في الوسط بحقول وزر بيضاوية (بطلب صاحب المشروع،
 * مستوحى من تطبيقات صحية ودودة). ألوان مصمتة دون شفافية. `.on-board` في globals.css يقلب ألوان المكونات.
 */
export default async function LoginPage() {
  const { t } = await getI18n();
  return (
    <div className="on-board relative isolate flex min-h-dvh flex-1 flex-col overflow-hidden bg-board text-board-ink">
      {/* نقش دبابيس الشعار (globals.css: .pin-pattern) */}
      <span aria-hidden className="pin-pattern pointer-events-none absolute inset-0 -z-10" />

      <header className="flex items-center gap-1 px-3 py-3 sm:px-6">
        {/* الخريطة: كرة أرضية تدور وتحتها الكلمة (components/layout/globe.tsx) */}
        <Link
          href="/"
          className="group flex min-h-11 min-w-14 flex-col items-center justify-center gap-1 rounded-lg px-2 py-1 text-board-ink/85 transition-colors hover:bg-board-ink/10 hover:text-board-ink"
        >
          <Globe className="size-8" />
          <span className="text-xs leading-none font-semibold">{t.nav.map}</span>
        </Link>
        <div className="ms-auto flex items-center gap-1">
          <LanguageSwitch className="text-board-ink/80 hover:bg-board-ink/10 hover:text-board-ink" />
          <ThemeToggle className="text-board-ink/80 hover:bg-board-ink/10 hover:text-board-ink" />
        </div>
      </header>

      <main id="main" className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-7 px-5 pt-2 pb-12">
        <div className="flex flex-col items-center gap-3 text-center">
          <Logo animated className="size-20" />
          <p className="text-[2rem] leading-tight font-bold">{t.meta.siteName}</p>
          <h1 className="text-lg font-medium text-board-ink/85">{t.auth.loginTitle}</h1>
          {/* من وصل هنا بالغلط (مواطن يبحث عن منشأة) يفهم من النظرة الأولى ويرجع بضغطة */}
          <p className="text-sm text-board-ink/80">{t.auth.visitorsNote}</p>
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-2 rounded-full border border-board-ink/40 px-5 font-semibold transition-colors hover:bg-board-ink/10"
          >
            <MapIcon aria-hidden className="size-5" />
            {t.auth.browseMap}
          </Link>
        </div>

        <section aria-labelledby="roles-title" className="flex flex-col gap-2">
          <h2 id="roles-title" className="sr-only">
            {t.auth.rolesTitle}
          </h2>
          <div className="grid gap-2">
            <IconCard
              tone="board"
              icon={<Building2 />}
              title={t.auth.roles.facility.title}
              description={t.auth.roles.facility.body}
            />
            <IconCard tone="board" icon={<ShieldCheck />} title={t.auth.roles.admin.title} description={t.auth.roles.admin.body} />
          </div>
        </section>

        <Suspense>
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}
