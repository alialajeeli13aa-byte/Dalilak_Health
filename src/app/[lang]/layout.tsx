import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic } from "next/font/google";
import { SerwistProvider } from "@serwist/turbopack/react";
import { DirectionProvider } from "@/components/ui/direction";
import { DevServiceWorkerReset } from "@/components/layout/dev-sw-reset";
import { themeInitScript } from "@/components/layout/theme";
import { I18nProvider } from "@/i18n/client";
import { dirOf, getDictionary, isLocale, LOCALES, localizePath } from "@/i18n";
import { siteUrl } from "@/lib/links";
import "../globals.css";

const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-plex-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// لا نحمّله مسبقاً: الخط العربي يتضمن الحروف اللاتينية، والإنجليزي يُجلب عند الحاجة فقط
// (يوفّر نحو 70KB قبل أول عرض على الهواتف البطيئة)
const plexLatin = IBM_Plex_Sans({
  variable: "--font-plex-latin",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: false,
});

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: t.meta.defaultTitle, template: `%s | ${t.meta.siteName}` },
    description: t.meta.description,
    applicationName: t.meta.siteName,
    appleWebApp: { capable: true, title: t.meta.siteName, statusBarStyle: "default" },
    formatDetection: { telephone: false },
    openGraph: { siteName: t.meta.siteName, locale: lang === "ar" ? "ar_LY" : "en_GB", type: "website" },
    alternates: { languages: { ar: localizePath("ar", "/"), en: localizePath("en", "/") } },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4F7FB" },
    { media: "(prefers-color-scheme: dark)", color: "#0A1020" },
  ],
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dir = dirOf(lang);
  const t = getDictionary(lang);

  const content = (
    <I18nProvider locale={lang}>
      <DirectionProvider dir={dir}>{children}</DirectionProvider>
    </I18nProvider>
  );

  return (
    <html
      lang={lang}
      dir={dir}
      data-theme="light"
      className={`${plexArabic.variable} ${plexLatin.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only z-[2000] rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
        >
          {t.common.skipToContent}
        </a>
        {process.env.NODE_ENV === "development" ? (
          // في التطوير لا نسجّل service worker أصلاً (خيار disable وحده لا يمنع التسجيل)
          <>
            <DevServiceWorkerReset />
            {content}
          </>
        ) : (
          <SerwistProvider swUrl="/serwist/sw.js">{content}</SerwistProvider>
        )}
      </body>
    </html>
  );
}
