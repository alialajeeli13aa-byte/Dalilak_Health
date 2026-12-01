import type { Metadata } from "next";
import { Suspense } from "react";
import { Building2, ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { getDictionary, localeFrom } from "@/i18n";
import { LoginForm } from "./login-form";

export async function generateMetadata({ params }: PageProps<"/[lang]/login">): Promise<Metadata> {
  const t = getDictionary(localeFrom((await params).lang));
  return { title: t.auth.loginTitle, robots: { index: false } };
}

export default async function LoginPage() {
  const { t } = await getI18n();
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-[1.75rem] leading-tight font-bold">{t.auth.loginTitle}</h1>
        <p className="text-ink-muted">{t.auth.loginSubtitle}</p>
      </header>
      <section aria-labelledby="roles-title" className="flex flex-col gap-2">
        <h2 id="roles-title" className="sr-only">
          {t.auth.rolesTitle}
        </h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="flex gap-3 rounded-xl border border-line bg-surface p-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
              <Building2 aria-hidden className="size-5" />
            </span>
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-bold">{t.auth.roles.facility.title}</p>
              <p className="text-xs text-ink-muted">{t.auth.roles.facility.body}</p>
            </div>
          </div>
          <div className="flex gap-3 rounded-xl border border-line bg-surface p-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-ink">
              <ShieldCheck aria-hidden className="size-5" />
            </span>
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-bold">{t.auth.roles.admin.title}</p>
              <p className="text-xs text-ink-muted">{t.auth.roles.admin.body}</p>
            </div>
          </div>
        </div>
      </section>
      <div className="rounded-card border border-line bg-surface shadow-card p-5 sm:p-6">
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
      <div className="flex flex-col gap-2 text-ink-muted">
        <p>
          {t.auth.noAccount}{" "}
          <Link href="/register" className="font-semibold text-primary underline-offset-4 hover:underline">
            {t.auth.registerFree}
          </Link>
        </p>
        <p>
          {t.auth.browseAsVisitor}{" "}
          <Link href="/" className="font-semibold text-primary underline-offset-4 hover:underline">
            {t.auth.openMap}
          </Link>
        </p>
      </div>
    </div>
  );
}
