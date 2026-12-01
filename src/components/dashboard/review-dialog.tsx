"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import type { ActionResult } from "@/types/domain";
import { useI18n } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormMessage } from "./form-parts";

type Decision = "approved" | "rejected";

/** نافذة مراجعة مشتركة (الترخيص وطلبات الاشتراك): تفاصيل + مستند + قبول أو رفض بسبب */
export function ReviewDialog({
  trigger,
  title,
  description,
  children,
  approveLabel,
  rejectLabel,
  onReview,
}: {
  trigger: ReactNode;
  title: string;
  description?: string;
  children: ReactNode;
  approveLabel: string;
  rejectLabel: string;
  onReview: (decision: Decision, reason: string) => Promise<ActionResult>;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function reset(next: boolean) {
    setOpen(next);
    if (!next) {
      setRejecting(false);
      setReason("");
      setStatus(null);
    }
  }

  function submit(decision: Decision) {
    setStatus(null);
    startTransition(async () => {
      try {
        const r = await onReview(decision, reason);
        if (!r.ok) {
          setStatus({ ok: false, message: r.fieldErrors?.reason ?? r.error });
          return;
        }
        reset(false);
        router.refresh();
      } catch {
        setStatus({ ok: false, message: "network" });
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
        {rejecting && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="review-reason">{t.license.rejectReason}</Label>
            <Textarea id="review-reason" rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
            <p className="text-xs text-ink-muted">{t.license.rejectReasonHint}</p>
          </div>
        )}
        <FormMessage status={status} />
        <DialogFooter className="gap-2">
          {rejecting ? (
            <>
              <Button variant="ghost" onClick={() => setRejecting(false)} disabled={pending}>
                {t.common.cancel}
              </Button>
              <Button variant="destructive" onClick={() => submit("rejected")} disabled={pending}>
                <XCircle aria-hidden />
                {t.license.confirmReject}
              </Button>
            </>
          ) : (
            <>
              <Button variant="destructive" onClick={() => setRejecting(true)} disabled={pending}>
                <XCircle aria-hidden />
                {rejectLabel}
              </Button>
              <Button onClick={() => submit("approved")} disabled={pending}>
                <CheckCircle2 aria-hidden />
                {approveLabel}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
