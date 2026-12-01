"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { FileText, Loader2, Trash2, Upload } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { translateMessage } from "@/i18n";
import { Button } from "@/components/ui/button";
import { compressImage } from "@/lib/image";
import { MAX_DOC_IMAGE_BYTES, MAX_DOC_PDF_BYTES } from "@/lib/validation";
import { cn } from "@/lib/utils";

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("readFailed"));
    reader.readAsDataURL(file);
  });
}

/**
 * رفع مستند (الترخيص أو إيصال التحويل): صورة تُضغط إلى WebP بدقة كافية للقراءة، أو PDF كما هو.
 * القيمة data URL تُرسل مع النموذج؛ الخادم يتحقق من الصيغة والحجم من جديد.
 */
export function DocumentField({
  id,
  label,
  value,
  onChange,
  error,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (dataUrl: string) => void;
  error?: string;
}) {
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const isPdf = value.startsWith("data:application/pdf");
  const shownError = localError ?? (error ? translateMessage(t, error) : null);

  async function handle(file: File | undefined) {
    if (!file) return;
    setLocalError(null);
    setBusy(true);
    try {
      if (file.type === "application/pdf") {
        if (file.size > MAX_DOC_PDF_BYTES) throw new Error("pdfTooLarge");
        onChange(await readAsDataUrl(file));
      } else if (file.type.startsWith("image/")) {
        // دقة أعلى من صور المعرض حتى تبقى نصوص الترخيص مقروءة
        onChange(await compressImage(file, { maxDimension: 2200, maxBytes: MAX_DOC_IMAGE_BYTES }));
      } else {
        throw new Error("unsupported");
      }
      setFileName(file.name);
    } catch (e) {
      const key = e instanceof Error ? e.message : "";
      setLocalError(
        key === "pdfTooLarge" || key === "unsupported"
          ? t.document[key]
          : key === "tooLarge" || key === "readFailed" || key === "notImage"
            ? t.image[key]
            : t.messages.generic,
      );
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span id={`${id}-label`} className="text-[0.9375rem] font-medium">
        {label}
      </span>
      <div
        className={cn(
          "flex flex-wrap items-center gap-3 rounded-xl border border-dashed p-3",
          shownError ? "border-destructive/60 bg-destructive/5" : "border-line bg-surface-2",
        )}
      >
        <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-surface">
          {value && !isPdf ? (
            <Image src={value} alt="" fill unoptimized className="object-cover" sizes="64px" />
          ) : (
            <FileText aria-hidden className={cn("size-7", value ? "text-primary" : "text-ink-muted")} />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold">
            {value ? (fileName ?? (isPdf ? t.document.pdf : t.document.image)) : t.document.choose}
          </span>
          <span className="text-xs text-ink-muted">{t.document.hint}</span>
        </div>
        <div className="flex gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => input.current?.click()}
            aria-describedby={shownError ? `${id}-error` : undefined}
          >
            {busy ? <Loader2 aria-hidden className="animate-spin" /> : <Upload aria-hidden />}
            {busy ? t.document.processing : value ? t.document.change : t.document.choose}
          </Button>
          {value && !busy && (
            <Button type="button" variant="ghost" size="icon-sm" onClick={() => onChange("")} aria-label={t.document.remove}>
              <Trash2 aria-hidden />
            </Button>
          )}
        </div>
        <input
          ref={input}
          id={id}
          type="file"
          accept="image/*,application/pdf"
          className="sr-only"
          tabIndex={-1}
          aria-labelledby={`${id}-label`}
          onChange={(e) => handle(e.target.files?.[0])}
        />
      </div>
      {shownError && (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {shownError}
        </p>
      )}
    </div>
  );
}
