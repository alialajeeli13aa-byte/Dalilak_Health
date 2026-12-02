"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Building2,
  Clock,
  CreditCard,
  Flag,
  Images,
  LayoutDashboard,
  ListChecks,
  MapPinned,
  Moon,
  Package,
  Plane,
  ShieldCheck,
  Stethoscope,
  Store,
  Wallet,
} from "lucide-react";
import { Link } from "@/i18n/link";
import { splitLocale } from "@/i18n/config";
import { cn } from "@/lib/utils";

const ICONS = {
  BarChart3,
  Building2,
  Clock,
  CreditCard,
  Images,
  LayoutDashboard,
  ListChecks,
  Flag,
  MapPinned,
  Moon,
  Package,
  Plane,
  ShieldCheck,
  Stethoscope,
  Store,
  Wallet,
};

/** الأيقونة بالاسم: لا يمكن إرسال المكونات من الخادم إلى المتصفح كخصائص */
export type NavItem = { href: string; label: string; icon: keyof typeof ICONS };
export type NavOrientation = "vertical" | "horizontal";

/** عمودي في العمود الجانبي، وأفقي قابل للتمرير في الهاتف */
export function DashboardNav({
  items,
  label,
  orientation = "vertical",
}: {
  items: NavItem[];
  label: string;
  orientation?: NavOrientation;
}) {
  const path = splitLocale(usePathname() || "/").path;
  const navRef = useRef<HTMLElement>(null);
  const horizontal = orientation === "horizontal";

  // في الهاتف: نُبقي القسم الحالي ظاهراً في الشريط الأفقي
  useEffect(() => {
    if (!horizontal) return;
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [path, horizontal]);

  const isActive = (href: string) => (href === items[0]?.href ? path === href : path === href || path.startsWith(`${href}/`));

  return (
    <nav
      ref={navRef}
      aria-label={label}
      // الهاتف: تلاشٍ عند حافة النهاية يوحي بوجود أقسام أخرى (كان الشريط مقصوصاً دون إشارة)
      className={cn(
        horizontal &&
          "-mx-4 overflow-x-auto ps-4 pe-12 [scrollbar-width:none] ltr:[mask-image:linear-gradient(to_right,#000_85%,transparent)] rtl:[mask-image:linear-gradient(to_left,#000_85%,transparent)]",
      )}
    >
      <ul className={cn("flex gap-1", !horizontal && "flex-col")}>
        {items.map(({ href, label: text, icon }) => {
          const active = isActive(href);
          const Icon = ICONS[icon];
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg whitespace-nowrap transition-colors",
                  horizontal ? "h-11 px-3 text-sm" : "h-11 px-3 text-[0.9375rem]",
                  // القسم الحالي = «أنت هنا»: لوح داكن بأيقونة صفراء، كما في رأس الموقع
                  active
                    ? "bg-board font-bold text-board-ink [&_svg]:text-signal"
                    : "text-ink-muted hover:bg-muted hover:text-ink",
                )}
              >
                <Icon aria-hidden className={cn("shrink-0", horizontal ? "size-4" : "size-5")} />
                {text}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
