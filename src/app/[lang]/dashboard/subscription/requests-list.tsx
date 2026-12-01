"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { SubscriptionRequestInfo } from "@/types/domain";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { plural } from "@/i18n";
import { Button } from "@/components/ui/button";
import { DocumentViewer } from "@/components/dashboard/document-viewer";
import { FormMessage } from "@/components/dashboard/form-parts";
import { REQUEST_TONE, StatusPill } from "@/components/dashboard/status-pill";
import { formatDate } from "@/lib/arabic";
import { cancelSubscriptionRequestAction } from "@/actions/dashboard";

/** طلبات الاشتراك التي أرسلتها المنشأة وحالتها */
export function RequestsList({ requests, planNames }: { requests: SubscriptionRequestInfo[]; planNames: Record<string, string> }) {
  const { t, locale } = useI18n();
  const R = t.requests;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function withdraw(id: string) {
    if (!window.confirm(R.confirmWithdraw)) return;
    setError(null);
    startTransition(async () => {
      try {
        const r = await cancelSubscriptionRequestAction(id);
        if (!r.ok) setError(r.error);
        router.refresh();
      } catch {
        setError("network");
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {error && <FormMessage status={{ ok: false, message: error }} />}
      <ul className="flex flex-col divide-y divide-line">
        {requests.map((r) => (
          <li key={r.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="font-semibold">
                {fmt(R.requestLine, {
                  plan: planNames[r.planId] ?? "—",
                  months: plural(locale, r.months, R.monthsOption),
                  amount: r.amountLyd.toLocaleString("en"),
                })}
              </span>
              <span className="text-sm text-ink-muted">{fmt(R.sentOn, { date: formatDate(r.createdAt, undefined, locale) })}</span>
              {r.status === "rejected" && r.rejectionReason && (
                <span className="text-sm text-destructive">{fmt(R.rejectedReason, { reason: r.rejectionReason })}</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone={REQUEST_TONE[r.status]}>{R.statuses[r.status]}</StatusPill>
              <DocumentViewer kind="receipt" id={r.id} title={R.receipt} label={R.viewReceipt} />
              {r.status === "pending" && (
                <Button size="sm" variant="ghost" disabled={pending} onClick={() => withdraw(r.id)}>
                  {R.withdraw}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
