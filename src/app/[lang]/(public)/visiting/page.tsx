import type { Metadata } from "next";
import { Plane } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { alternatesFor, getDictionary, localeFrom } from "@/i18n";
import { PageIntro } from "@/components/layout/page-intro";
import { PublicShell } from "@/components/layout/public-shell";
import { getUpcomingVisits } from "@/lib/data/public";
import { VisitsBoard } from "./visits-board";

export async function generateMetadata({ params }: PageProps<"/[lang]/visiting">): Promise<Metadata> {
  const locale = localeFrom((await params).lang);
  const t = getDictionary(locale);
  return {
    title: t.visitingPage.title,
    description: t.visitingPage.metaDescription,
    alternates: alternatesFor(locale, "/visiting"),
  };
}

export default async function VisitingPage() {
  const [{ t }, visits] = await Promise.all([getI18n(), getUpcomingVisits()]);
  return (
    <PublicShell>
      <div className="flex flex-col gap-6">
        <PageIntro
          icon={<Plane aria-hidden className="size-4 rtl:-scale-x-100" />}
          eyebrow={t.visitingPage.eyebrow}
          title={t.visitingPage.title}
          intro={t.visitingPage.intro}
        />
        <VisitsBoard visits={visits} />
      </div>
    </PublicShell>
  );
}
