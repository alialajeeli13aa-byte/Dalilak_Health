import type { Metadata } from "next";
import { Suspense } from "react";
import { ArrowLeft, Building2, ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { getDictionary, localeFrom } from "@/i18n";
import { LanguageSwitch } from "@/components/layout/language-switch";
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
  const role = "flex gap-3 rounded-card bg-[var(--board-raised)] p-3 text-start";
  return (
    <div className="on-board relative isolate flex min-h-dvh flex-1 flex-col overflow-hidden bg-board text-board-ink">
      {/* دائرتان مصمتتان بلون أفتح قليلاً من اللوح، دون شفافية زجاجية */}
      <span aria-hidden className="pointer-events-none absolute -end-40 -top-40 -z-10 size-[30rem] rounded-full bg-[var(--board-raised)]" />
      <span aria-hidden className="pointer-events-none absolute -start-32 -bottom-48 -z-10 size-[26rem] rounded-full bg-[var(--board-raised)]" />

      <header className="flex items-center gap-1 px-3 py-3 sm:px-6">
        <Link
          href="/"
          aria-label={t.nav.map}
          className="grid size-11 place-items-center rounded-full text-board-ink/85 transition-colors hover:bg-board-ink/10 hover:text-board-ink"
        >
          <ArrowLeft aria-hidden className="size-5 rtl:rotate-180" />
        </Link>
        <div className="ms-auto flex items-center gap-1">
          <LanguageSwitch className="text-board-ink/80 hover:bg-board-ink/10 hover:text-board-ink" />
          <ThemeToggle className="text-board-ink/80 hover:bg-board-ink/10 hover:text-board-ink" />
        </div>
      </header>

      <main id="main" className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-7 px-5 pt-2 pb-12">
        <div className="flex flex-col items-center gap-3 text-center">
          <Logo className="size-20" />
          <p className="text-[2rem] leading-tight font-bold">{t.meta.siteName}</p>
          <h1 className="text-lg font-medium text-board-ink/85">{t.auth.loginTitle}</h1>
        </div>

        <section aria-labelledby="roles-title" className="flex flex-col gap-2">
          <h2 id="roles-title" className="sr-only">
            {t.auth.rolesTitle}
          </h2>
          <div className="grid gap-2">
            <div className={role}>
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-board-ink text-board">
                <Building2 aria-hidden className="size-5" />
              </span>
              <div className="flex flex-col gap-0.5">
                <p className="text-sm font-bold">{t.auth.roles.facility.title}</p>
                <p className="text-xs text-board-ink/80">{t.auth.roles.facility.body}</p>
              </div>
            </div>
            <div className={role}>
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-board-ink text-board">
                <ShieldCheck aria-hidden className="size-5" />
              </span>
              <div className="flex flex-col gap-0.5">
                <p className="text-sm font-bold">{t.auth.roles.admin.title}</p>
                <p className="text-xs text-board-ink/80">{t.auth.roles.admin.body}</p>
              </div>
            </div>
          </div>
        </section>

        <Suspense>
          <LoginForm />
        </Suspense>

        <p className="text-center text-board-ink/80">
          {t.auth.browseAsVisitor}{" "}
          <Link href="/" className="font-semibold text-board-ink underline underline-offset-4">
            {t.auth.openMap}
          </Link>
        </p>
      </main>
    </div>
  );
}
