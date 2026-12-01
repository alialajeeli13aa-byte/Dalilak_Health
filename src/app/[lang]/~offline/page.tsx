import type { Metadata } from "next";
import { WifiOff } from "lucide-react";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { getDictionary, localeFrom } from "@/i18n";
import { Button } from "@/components/ui/button";
import { EMERGENCY_NUMBERS } from "@/lib/emergency";

export async function generateMetadata({ params }: PageProps<"/[lang]/~offline">): Promise<Metadata> {
  const t = getDictionary(localeFrom((await params).lang));
  return { title: t.offline.title, robots: { index: false } };
}

export default async function OfflinePage() {
  const { t } = await getI18n();
  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col items-start justify-center gap-4 px-4 py-10">
      <span className="grid size-14 place-items-center rounded-full bg-muted text-ink-muted">
        <WifiOff aria-hidden className="size-7" />
      </span>
      <h1 className="text-2xl font-bold">{t.offline.title}</h1>
      <p className="text-ink-muted">{t.offline.body}</p>
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link href="/">{t.nav.map}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/emergency">{t.emergencyPage.title}</Link>
        </Button>
      </div>
      <p className="text-sm text-ink-muted">
        {t.offline.emergency}{" "}
        {EMERGENCY_NUMBERS.map((n, i) => (
          <span key={n.number}>
            {i > 0 && " · "}
            <a href={`tel:${n.number}`} className="font-semibold text-emergency underline" dir="ltr">
              {n.number}
            </a>
          </span>
        ))}
      </p>
    </main>
  );
}
