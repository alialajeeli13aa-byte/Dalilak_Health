"use client";

import { Search } from "lucide-react";
import { Link } from "@/i18n/link";
import { useI18n } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { EmergencyLink } from "./emergency-link";
import { FacilityLoginLink } from "./facility-login-link";
import { LanguageSwitch } from "./language-switch";
import { Logo } from "./logo";
import { NavLinks } from "./nav-links";
import { SiteMenu } from "./site-menu";
import { ThemeToggle } from "./theme";

export function SiteHeader() {
  const { t, locale } = useI18n();
  // لوح الإرشاد: رأس داكن مسطّح في كل الصفحات العامة (CLAUDE.md §4)
  return (
    <header className="sticky top-0 z-40 bg-board text-board-ink">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-1.5 px-4">
        {/* الاسم الإنجليزي أطول: يختفي تحت 480px (الشعار يكفي)، ويُختصر بدل أن يدفع الأزرار خارج الشاشة */}
        <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-lg" aria-label={`${t.meta.siteName} — ${t.nav.map}`}>
          <Logo className="size-9 shrink-0" />
          <span className={cn("hidden min-w-0 flex-col leading-tight", locale === "en" ? "min-[480px]:flex" : "min-[380px]:flex")}>
            <span className="truncate text-base font-bold">{t.meta.siteName}</span>
            <span className="hidden truncate text-xs text-board-ink/70 sm:block">{t.meta.tagline}</span>
          </span>
        </Link>
        <NavLinks className="ms-6 hidden lg:block" />
        <div className="ms-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
          <Button asChild variant="ghost" size="icon" className="hidden size-10 text-board-ink hover:bg-board-ink/10 hover:text-board-ink sm:inline-flex" aria-label={t.nav.search}>
            <Link href="/search">
              <Search aria-hidden />
            </Link>
          </Button>
          <LanguageSwitch className="hidden text-board-ink/80 hover:bg-board-ink/10 hover:text-board-ink sm:inline-flex" />
          <ThemeToggle className="hidden text-board-ink hover:bg-board-ink/10 hover:text-board-ink sm:inline-flex" />
          <FacilityLoginLink className="ms-1 hidden border-board-ink/35 bg-transparent text-board-ink hover:border-board-ink hover:bg-board-ink/10 hover:text-board-ink md:inline-flex" />
          <FacilityLoginLink compact className="border-board-ink/35 bg-transparent text-board-ink hover:border-board-ink hover:bg-board-ink/10 hover:text-board-ink md:hidden" />
          <EmergencyLink compact className="sm:ms-1" />
          <SiteMenu className="size-10 text-board-ink hover:bg-board-ink/10 hover:text-board-ink lg:hidden" />
        </div>
      </div>
    </header>
  );
}
