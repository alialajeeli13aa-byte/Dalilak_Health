"use client";

import { useEffect, useState, useTransition } from "react";
import { ExternalLink, Eye, Loader2 } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { translateMessage } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getDocumentAction } from "@/actions/dashboard";

/**
 * عرض ملف الترخيص أو الإيصال: يُجلب من الخادم عند الضغط فقط (مع التحقق من الصلاحية)،
 * ويُحوَّل إلى رابط blob حتى يعمل الـ PDF داخل الصفحة وفي نافذة جديدة.
 */
export function DocumentViewer({
  kind,
  id,
  title,
  label,
}: {
  kind: "license" | "receipt";
  id: string;
  title: string;
  label?: string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [doc, setDoc] = useState<{ url: string; pdf: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // تحرير رابط blob عند الإغلاق
  useEffect(() => () => {
    if (doc) URL.revokeObjectURL(doc.url);
  }, [doc]);

  function show() {
    setOpen(true);
    if (doc) return;
    setError(null);
    startTransition(async () => {
      try {
        const r = await getDocumentAction(kind, id);
        if (!r.ok) return setError(translateMessage(t, r.error));
        const blob = await (await fetch(r.data.file)).blob();
        setDoc({ url: URL.createObjectURL(blob), pdf: blob.type === "application/pdf" });
      } catch {
        setError(t.messages.network);
      }
    });
  }

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={show}>
        <Eye aria-hidden />
        {label ?? t.document.view}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          {pending && (
            <p className="flex items-center gap-2 text-ink-muted">
              <Loader2 aria-hidden className="size-4 animate-spin" />
              {t.document.loading}
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {doc && (
            <div className="flex flex-col gap-3">
              {doc.pdf ? (
                <iframe src={doc.url} title={title} className="h-[70dvh] w-full rounded-lg border border-line" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- رابط blob محلي لا يمر عبر next/image
                <img src={doc.url} alt={title} className="max-h-[70dvh] w-full rounded-lg border border-line object-contain" />
              )}
              <a
                href={doc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline"
              >
                <ExternalLink aria-hidden className="size-4" />
                {t.document.openNewTab}
              </a>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
