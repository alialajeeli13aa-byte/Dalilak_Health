import { Compass } from "lucide-react";
import { Link } from "@/i18n/link";
import { getI18n } from "@/i18n/server";
import { Button } from "@/components/ui/button";
import { PublicShell } from "@/components/layout/public-shell";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <PublicShell>
      <div className="flex flex-col items-start gap-4 py-10">
        <span className="grid size-12 place-items-center rounded-full bg-primary-soft text-primary">
          <Compass aria-hidden className="size-6" />
        </span>
        <h1 className="text-[1.75rem] font-bold">{t.notFound.title}</h1>
        <p className="max-w-xl text-ink-muted">{t.notFound.body}</p>
        <div className="flex gap-2">
          <Button asChild>
            <Link href="/">{t.nav.map}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/search">{t.nav.search}</Link>
          </Button>
        </div>
      </div>
    </PublicShell>
  );
}
