import type { Metadata } from "next";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { fmt, getDictionary, localeFrom } from "@/i18n";
import { PageHeader, Panel } from "@/components/dashboard/form-parts";
import { DocumentViewer } from "@/components/dashboard/document-viewer";
import { LICENSE_TONE, StatusPill } from "@/components/dashboard/status-pill";
import { getDashboardContext } from "@/lib/dashboard";
import { licenseStatus } from "@/lib/data/queries";
import { formatDate } from "@/lib/arabic";
import { LicenseForm } from "./license-form";

export async function generateMetadata({ params }: PageProps<"/[lang]/dashboard/license">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).license.title };
}

export default async function LicensePage() {
  const [{ t, locale }, { facility, now }] = await Promise.all([getI18n(), getDashboardContext("/dashboard/license")]);
  const L = t.license;
  const { state, latest, valid } = licenseStatus(facility.id, now);
  const date = (iso: string) => formatDate(iso, undefined, locale);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={L.title} description={L.description} />

      <Panel title={L.current}>
        {latest ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                  <ShieldCheck aria-hidden className="size-6" />
                </span>
                <div className="flex flex-col gap-1">
                  <p className="font-bold" dir="auto">
                    {L.number}: {latest.number}
                  </p>
                  <p className="text-sm text-ink-muted" dir="auto">
                    {latest.authority}
                  </p>
                  <StatusPill tone={LICENSE_TONE[state]}>{L.statuses[state]}</StatusPill>
                </div>
              </div>
              <DocumentViewer kind="license" id={latest.id} title={`${L.title} — ${latest.number}`} />
            </div>
            <dl className="grid gap-x-6 gap-y-1 text-sm text-ink-muted sm:grid-cols-3">
              <div>{fmt(L.expiresOnValue, { date: date(latest.expiresOn) })}</div>
              <div>{fmt(L.submittedOn, { date: date(latest.submittedAt) })}</div>
              {latest.reviewedAt && <div>{fmt(L.reviewedOn, { date: date(latest.reviewedAt) })}</div>}
            </dl>
            {state === "rejected" && latest.rejectionReason && (
              <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
                {fmt(L.rejectedReason, { reason: latest.rejectionReason })}
              </p>
            )}
            {state === "pending" && <p className="rounded-lg bg-closing/10 p-3 text-sm text-closing-text">{L.pendingNote}</p>}
            {valid && <p className="rounded-lg bg-open/10 p-3 text-sm text-open-text">{fmt(L.validUntil, { date: date(valid.expiresOn) })}</p>}
          </div>
        ) : (
          <p className="text-ink-muted">{L.none}</p>
        )}
      </Panel>

      <Panel title={L.uploadNew}>
        <LicenseForm />
      </Panel>
    </div>
  );
}
