"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink, Settings2 } from "lucide-react";
import type { ReportKind } from "@/types/domain";
import { Link } from "@/i18n/link";
import { useI18n } from "@/i18n/client";
import { timeAgo } from "@/i18n";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/dashboard/form-parts";
import { facilityPath } from "@/lib/links";
import { useNow } from "@/lib/use-now";
import { manageFacilityAction, resolveReportAdminAction } from "@/actions/admin";

export type AdminReportRow = {
  id: string;
  kind: ReportKind;
  note: string | null;
  createdAt: string;
  facilityId: string;
  facilityName: string;
  facilitySlug: string;
};

export function AdminReports({ rows }: { rows: AdminReportRow[] }) {
  const { t, locale } = useI18n();
  const R = t.admin.reports;
  const router = useRouter();
  const now = useNow();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (rows.length === 0) {
    return <p className="rounded-card border border-dashed border-line bg-surface p-6 text-ink-muted">{R.none}</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {error && <FormMessage status={{ ok: false, message: error }} />}
      <ul className="flex flex-col gap-3">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-col gap-3 rounded-card border border-line bg-surface shadow-card p-4 lg:flex-row lg:items-center">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="font-semibold">{t.report.kinds[r.kind]}</p>
              <p className="text-sm text-ink-muted">
                {r.facilityName}
                {now ? ` · ${timeAgo(t, locale, r.createdAt, now)}` : ""}
              </p>
              {r.note && (
                <p dir="auto" className="text-sm">
                  «{r.note}»
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm" variant="ghost">
                <Link href={facilityPath(r.facilitySlug)} target="_blank">
                  <ExternalLink aria-hidden />
                  {R.page}
                </Link>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={pending}
                onClick={() => startTransition(() => manageFacilityAction(r.facilityId, locale))}
              >
                <Settings2 aria-hidden />
                {R.fix}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    try {
                      const res = await resolveReportAdminAction(r.id);
                      if (!res.ok) setError(res.error);
                      router.refresh();
                    } catch {
                      setError("network");
                    }
                  })
                }
              >
                <CheckCircle2 aria-hidden />
                {R.resolve}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
