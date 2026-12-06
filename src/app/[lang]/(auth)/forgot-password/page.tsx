import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { getDictionary, localeFrom } from "@/i18n";
import { LanguageSwitch } from "@/components/layout/language-switch";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme";
import { ForgotPasswordForm } from "./forgot-form";

export async function generateMetadata({ params }: PageProps<"/[lang]/forgot-password">): Promise<Metadata> {
  const t = getDictionary(localeFrom((await params).lang));
  return { title: t.auth.forgot.title, robots: { index: false } };
}

/**
 * «نسيت كلمة المرور» على لوح الإرشاد (بنفس شكل شاشة الدخول).
 * واجهة فقط حالياً: لا يوجد رابط إليها من شاشة الدخول حتى تُربط بطريقة إرسال حقيقية.
 */
export default async function ForgotPasswordPage() {
  const { t } = await getI18n();
  return (
    <div className="on-board relative isolate flex min-h-dvh flex-1 flex-col overflow-hidden bg-board text-board-ink">
      <span aria-hidden className="pin-pattern pointer-events-none absolute inset-0 -z-10" />

      <header className="flex items-center gap-1 px-3 py-3 sm:px-6">
        <Link
          href="/login"
          className="inline-flex h-11 items-center gap-2 rounded-full ps-3 pe-4 font-semibold text-board-ink/85 transition-colors hover:bg-board-ink/10 hover:text-board-ink"
        >
          <ArrowLeft aria-hidden className="size-5 rtl:rotate-180" />
          {t.auth.signIn}
        </Link>
        <div className="ms-auto flex items-center gap-1">
          <LanguageSwitch className="text-board-ink/80 hover:bg-board-ink/10 hover:text-board-ink" />
          <ThemeToggle className="text-board-ink/80 hover:bg-board-ink/10 hover:text-board-ink" />
        </div>
      </header>

      <main id="main" className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-5 pt-2 pb-12">
        <Logo className="mx-auto size-16" />
        <ForgotPasswordForm />
      </main>
    </div>
  );
}
