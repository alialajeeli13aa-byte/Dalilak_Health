import type { ReactNode } from "react";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { NAV_LINKS } from "@/lib/strings";
import { Logo } from "./logo";
import { SiteHeader } from "./site-header";

/** هيكل الصفحات العامة (غير الخريطة) */
export async function PublicShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const { t } = await getI18n();
  return (
    <>
      <SiteHeader />
      <main id="main" className={`mx-auto w-full flex-1 px-4 py-6 md:py-10 ${wide ? "max-w-6xl" : "max-w-5xl"}`}>
        {children}
      </main>
      {/* تذييل داكن ثابت في المظهرين */}
      <footer className="mt-12 bg-board text-board-ink">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div className="flex flex-col gap-3">
            <Link href="/" className="flex items-center gap-2.5 self-start rounded-lg text-lg font-bold">
              <span className="grid size-10 place-items-center rounded-xl bg-white">
                <Logo className="size-7" />
              </span>
              {t.meta.siteName}
            </Link>
            <p className="max-w-sm text-sm text-white/65">{t.meta.description}</p>
          </div>
          <FooterColumn title={t.footer.browse} links={NAV_LINKS.map((l) => ({ href: l.href, label: t.nav[l.key] }))} />
          <FooterColumn
            title={t.footer.forFacilities}
            links={[
              { href: "/register", label: t.footer.registerFree },
              { href: "/login", label: t.footer.login },
            ]}
          />
        </div>
        <div className="border-t border-white/10">
          <p className="mx-auto w-full max-w-6xl px-4 py-4 text-xs text-white/55">
            © {t.meta.siteName}. {t.footer.rights}
          </p>
        </div>
      </footer>
    </>
  );
}

function FooterColumn({ title, links }: { title: string; links: readonly { href: string; label: string }[] }) {
  return (
    <nav aria-label={title} className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      <ul className="flex flex-col gap-0.5 text-sm text-white/65">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="inline-flex min-h-9 items-center hover:text-white">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
