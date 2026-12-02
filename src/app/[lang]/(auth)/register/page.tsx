import type { Metadata } from "next";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { getDictionary, localeFrom, pickName } from "@/i18n";
import { getCities } from "@/lib/data/public";
import { AuthShell } from "@/components/layout/auth-shell";
import { RegisterForm } from "./register-form";

export async function generateMetadata({ params }: PageProps<"/[lang]/register">): Promise<Metadata> {
  const t = getDictionary(localeFrom((await params).lang));
  return { title: t.auth.registerTitle, robots: { index: false } };
}

export default async function RegisterPage() {
  const [{ t, locale }, cities] = await Promise.all([getI18n(), getCities()]);
  return (
    <AuthShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-1.5">
          <h1 className="text-[1.75rem] leading-tight font-bold">{t.auth.registerTitle}</h1>
          <p className="text-ink-muted">{t.auth.registerIntro}</p>
        </header>
        <RegisterForm cities={cities.map((c) => ({ id: c.id, name: pickName(locale, c.name, c.nameEn), lat: c.lat, lng: c.lng }))} />
        <p className="text-ink-muted">
          {t.auth.haveAccount}{" "}
          <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">
            {t.auth.signIn}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
