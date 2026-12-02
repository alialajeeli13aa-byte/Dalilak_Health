"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Flag } from "lucide-react";
import type { ReportKind } from "@/types/domain";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { plural, timeAgo } from "@/i18n";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/dashboard/form-parts";
import { useNow } from "@/lib/use-now";
import { confirmDataAction, resolveReportAction } from "@/actions/dashboard";

type Report = { id: string; kind: ReportKind; note: string | null; createdAt: string };

/** بلاغات الزوار المفتوحة: تصحّح المنشأة المعلومة ثم تعلّم البلاغ بأنه عولج */
export function ReportsPanel({ reports }: { reports: Report[] }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const now = useNow();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const R = t.dashboard.home.reports;

  function resolve(id: string) {
    setError(null);
    startTransition(async () => {
      try {
        const r = await resolveReportAction(id);
        if (!r.ok) setError(r.error);
        router.refresh();
      } catch {
        setError("network");
      }
    });
  }

  return (
    <section className="flex flex-col gap-3 rounded-card border border-closing/40 bg-closing/8 p-4 md:p-5" aria-labelledby="reports-title">
      <h2 id="reports-title" className="flex items-center gap-2 text-lg font-semibold text-closing-text">
        <Flag aria-hidden className="size-5" />
        {plural(locale, reports.length, R.title)}
      </h2>
      <p className="text-sm text-ink">{R.hint}</p>
      <ul className="flex flex-col gap-2">
        {reports.map((r) => (
          <li key={r.id} className="flex flex-col gap-3 rounded-lg bg-surface p-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="font-semibold">{t.report.kinds[r.kind]}</span>
              {r.note && (
                <span dir="auto" className="text-sm text-ink">
                  «{r.note}»
                </span>
              )}
              {now && <span className="text-xs text-ink-muted">{timeAgo(t, locale, r.createdAt, now)}</span>}
            </div>
            <Button size="sm" variant="outline" className="h-11 self-start sm:h-9 sm:self-auto" onClick={() => resolve(r.id)} disabled={pending}>
              <CheckCircle2 aria-hidden />
              {R.resolve}
            </Button>
          </li>
        ))}
      </ul>
      {error && <FormMessage status={{ ok: false, message: error }} />}
    </section>
  );
}

export function ConfirmDataButton({ updatedAt }: { updatedAt: string }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const now = useNow();
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const H = t.dashboard.home;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              try {
                const r = await confirmDataAction();
                setStatus(r.ok ? { ok: true, message: H.confirmed } : { ok: false, message: r.error });
                router.refresh();
              } catch {
                setStatus({ ok: false, message: "network" });
              }
            })
          }
        >
          <CheckCircle2 aria-hidden />
          {H.confirm}
        </Button>
        {now && <span className="text-sm text-ink-muted">{fmt(H.lastUpdate, { ago: timeAgo(t, locale, updatedAt, now) })}</span>}
      </div>
      <FormMessage status={status} />
    </div>
  );
}
