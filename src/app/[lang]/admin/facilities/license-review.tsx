"use client";

import { ShieldCheck } from "lucide-react";
import type { LicenseInfo, LicenseState } from "@/types/domain";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { Button } from "@/components/ui/button";
import { DocumentViewer } from "@/components/dashboard/document-viewer";
import { ReviewDialog } from "@/components/dashboard/review-dialog";
import { LICENSE_TONE, StatusPill } from "@/components/dashboard/status-pill";
import { formatDate } from "@/lib/arabic";
import { reviewLicenseAction } from "@/actions/admin";

/** مراجعة ترخيص منشأة: التفاصيل والملف ثم القبول (مع التفعيل للمنشأة الجديدة) أو الرفض بسبب */
export function LicenseReview({
  license,
  state,
  facilityName,
  facilityPending,
}: {
  license: LicenseInfo | null;
  state: LicenseState;
  facilityName: string;
  facilityPending: boolean;
}) {
  const { t, locale } = useI18n();
  const L = t.license;
  if (!license) return <span className="text-sm text-ink-muted">{L.noLicense}</span>;
  const date = (iso: string) => formatDate(iso, undefined, locale);

  return (
    <ReviewDialog
      trigger={
        <Button size="sm" variant={state === "pending" ? "default" : "outline"}>
          <ShieldCheck aria-hidden />
          {state === "pending" ? L.review : L.view}
        </Button>
      }
      title={fmt(L.reviewTitle, { name: facilityName })}
      approveLabel={facilityPending ? L.approveAndActivate : L.approve}
      rejectLabel={L.reject}
      onReview={(decision, reason) => reviewLicenseAction(license.id, { decision, reason }, facilityPending)}
    >
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface-2 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-bold" dir="auto">
            {L.number}: {license.number}
          </p>
          <StatusPill tone={LICENSE_TONE[state]}>{L.statuses[state]}</StatusPill>
        </div>
        <p className="text-sm" dir="auto">
          {L.authority}: {license.authority}
        </p>
        <p className="text-sm text-ink-muted">
          {fmt(L.expiresOnValue, { date: date(license.expiresOn) })} · {fmt(L.submittedOn, { date: date(license.submittedAt) })}
        </p>
        {license.rejectionReason && (
          <p className="text-sm text-destructive">{fmt(L.rejectedReason, { reason: license.rejectionReason })}</p>
        )}
        <DocumentViewer kind="license" id={license.id} title={fmt(L.reviewTitle, { name: facilityName })} />
      </div>
    </ReviewDialog>
  );
}
