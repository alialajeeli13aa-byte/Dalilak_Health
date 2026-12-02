"use client";

import { useState, useTransition } from "react";
import { Flag } from "lucide-react";
import type { ReportKind } from "@/types/domain";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { translateMessage } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Illustration } from "@/components/layout/illustration";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormMessage } from "@/components/dashboard/form-parts";
import { REPORT_KINDS } from "@/lib/strings";
import { cn } from "@/lib/utils";
import { reportProblemAction } from "@/actions/public";

/** «الإبلاغ عن معلومة خاطئة»: يحدد الزائر الخطأ، وتطّلع عليه المنشأة والإدارة */
export function ReportDialog({ facilityId, facilityName }: { facilityId: string; facilityName: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ReportKind | null>(null);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function reset(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      setKind(null);
      setNote("");
      setSent(false);
      setError(null);
    }
  }

  function submit() {
    if (!kind) {
      setError(t.report.chooseKind);
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        const r = await reportProblemAction({ facilityId, kind, note });
        if (r.ok) setSent(true);
        else setError(translateMessage(t, r.error));
      } catch {
        setError(t.messages.network);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogTrigger asChild>
        <Button variant="ghost" className="w-full text-ink-muted">
          <Flag aria-hidden />
          {t.report.button}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        {sent ? (
          <>
            <Illustration name="report-sent" className="mx-auto w-full max-w-[220px]" />
            <DialogHeader>
              <DialogTitle>{t.report.thanksTitle}</DialogTitle>
              <DialogDescription>{t.report.thanksBody}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button onClick={() => reset(false)}>{t.report.ok}</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{t.report.title}</DialogTitle>
              <DialogDescription>{fmt(t.report.description, { name: facilityName })}</DialogDescription>
            </DialogHeader>
            <fieldset className="flex flex-col gap-2">
              <legend className="sr-only">{t.report.kindLegend}</legend>
              {REPORT_KINDS.map((k) => (
                <label
                  key={k}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 transition-colors",
                    kind === k ? "border-primary bg-primary-soft" : "border-line hover:bg-muted",
                  )}
                >
                  <input
                    type="radio"
                    name="report-kind"
                    value={k}
                    checked={kind === k}
                    onChange={() => setKind(k)}
                    className="size-4 accent-[var(--primary)]"
                  />
                  {t.report.kinds[k]}
                </label>
              ))}
            </fieldset>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="report-note">{t.report.details}</Label>
              <Textarea
                id="report-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={300}
                rows={3}
                placeholder={t.report.detailsPlaceholder}
              />
            </div>
            {error && <FormMessage status={{ ok: false, message: error }} />}
            <DialogFooter>
              <Button onClick={submit} disabled={pending}>
                {pending ? t.report.sending : t.report.send}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
