"use client";

import type { ReportKind } from "@/types/domain";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { plural, timeAgo } from "@/i18n";
import { StatusPill } from "@/components/dashboard/status-pill";
import { useNow } from "@/lib/use-now";

/** من هذا العدد فأكثر يُميَّز البلاغ (نشاط غير عادي يستحق المتابعة) */
export const REPORT_HIGH_VOLUME = 10;

export type ReportView = {
  id: string;
  kind: ReportKind;
  count: number;
  notes: string[];
  lastReportedAt: string;
};

/** بلاغ مدموج: النوع، كم زائراً أبلغ ومتى آخرهم، وآخر الملاحظات. مشترك بين لوحة المنشأة والمدير */
export function ReportSummary({ report, facilityName }: { report: ReportView; facilityName?: string }) {
  const { t, locale } = useI18n();
  const now = useNow();
  const R = t.report;
  const meta = [
    facilityName,
    plural(locale, report.count, R.reporters),
    now ? fmt(R.lastReport, { ago: timeAgo(t, locale, report.lastReportedAt, now) }) : null,
  ].filter(Boolean);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-semibold">{R.kinds[report.kind]}</span>
        {report.count >= REPORT_HIGH_VOLUME && <StatusPill tone="warn">{R.highVolume}</StatusPill>}
      </p>
      <p className="text-sm text-ink-muted">{meta.join(" · ")}</p>
      {report.notes.length > 0 && (
        <ul className="flex flex-col gap-0.5">
          {report.notes.map((note) => (
            <li key={note} dir="auto" className="text-sm text-ink">
              «{note}»
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
