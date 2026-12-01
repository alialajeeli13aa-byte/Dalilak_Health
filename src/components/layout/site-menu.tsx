"use client";

import NextLink from "next/link";
import { Ambulance, Building2, Languages, LogIn, Map, Menu, Monitor, Moon, Pill, Search, Stethoscope, Sun } from "lucide-react";
import { Link } from "@/i18n/link";
import { useI18n } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useOtherLocaleHref } from "./language-switch";
import { setTheme, useTheme, type ThemeChoice } from "./theme";

export function SiteMenu({ className }: { className?: string }) {
  const { t } = useI18n();
  const theme = useTheme();
  const { other, href } = useOtherLocaleHref();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t.common.menu} className={className}>
          <Menu aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {/* مدخل المنشآت أولاً حتى يكون ظاهراً */}
        <DropdownMenuItem asChild className="font-semibold text-primary focus:text-primary">
          <Link href="/login">
            <LogIn aria-hidden className="text-primary rtl:-scale-x-100" /> {t.nav.facilityLogin}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/register">
            <Building2 aria-hidden /> {t.nav.register}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/">
            <Map aria-hidden /> {t.nav.map}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/search">
            <Search aria-hidden /> {t.nav.search}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/on-duty">
            <Pill aria-hidden /> {t.nav.onDuty}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/visiting">
            <Stethoscope aria-hidden /> {t.nav.visiting}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/emergency">
            <Ambulance aria-hidden /> {t.nav.emergency}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <NextLink href={href} hrefLang={other}>
            <Languages aria-hidden /> <span lang={other}>{t.settings.switchLanguage}</span>
          </NextLink>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>{t.settings.theme}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={(v) => setTheme(v as ThemeChoice)}>
          <DropdownMenuRadioItem value="light">
            <Sun aria-hidden /> {t.settings.light}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            <Moon aria-hidden /> {t.settings.dark}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            <Monitor aria-hidden /> {t.settings.system}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
