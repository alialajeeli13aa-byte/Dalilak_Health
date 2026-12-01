"use client";

import { Receipt } from "lucide-react";
import type { SubscriptionRequestInfo } from "@/types/domain";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { plural } from "@/i18n";
import { Button } from "@/components/ui/button";
import { DocumentViewer } from "@/components/dashboard/document-viewer";
import { ReviewDialog } from "@/components/dashboard/review-dialog";
import { formatDate } from "@/lib/arabic";
import { reviewSubscriptionRequestAction } from "@/actions/admin";

export type PendingRequestRow = SubscriptionRequestInfo & { facilityName: string; planName: string };

/** طلبات الاشتراك الجديدة: مراجعة الإيصال ثم التفعيل أو الرفض */
export function RequestsReview({ rows }: { rows: PendingRequestRow[] }) {
  const { t, locale } = useI18n();
  const R = t.requests;
  if (rows.length === 0) return <p className="text-ink-muted">{R.adminEmpty}</p>;

  return (
    <ul className="flex flex-col divide-y divide-line">
      {rows.map((r) => {
        const line = fmt(R.requestLine, {
          plan: r.planName,
          months: plural(locale, r.months, R.monthsOption),
          amount: r.amountLyd.toLocaleString("en"),
        });
        return (
          <li key={r.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-closing/15 text-closing-text">
                <Receipt aria-hidden className="size-5" />
              </span>
              <div className="flex min-w-0 flex-col">
                <span className="font-semibold">{r.facilityName}</span>
                <span className="text-sm">{line}</span>
                <span className="text-xs text-ink-muted">{fmt(R.sentOn, { date: formatDate(r.createdAt, undefined, locale) })}</span>
              </div>
            </div>
            <ReviewDialog
              trigger={<Button size="sm">{R.reviewButton}</Button>}
              title={fmt(R.reviewTitle, { plan: r.planName, name: r.facilityName })}
              approveLabel={R.approve}
              rejectLabel={R.reject}
              onReview={(decision, reason) => reviewSubscriptionRequestAction(r.id, { decision, reason })}
            >
              <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface-2 p-4 text-sm">
                <p className="text-base font-bold">{line}</p>
                {r.paymentRef && <p dir="auto">{fmt(R.ref, { ref: r.paymentRef })}</p>}
                {r.note && (
                  <p dir="auto" className="text-ink-muted">
                    «{r.note}»
                  </p>
                )}
                <DocumentViewer kind="receipt" id={r.id} title={R.receipt} label={R.viewReceipt} />
              </div>
            </ReviewDialog>
          </li>
        );
      })}
    </ul>
  );
}
