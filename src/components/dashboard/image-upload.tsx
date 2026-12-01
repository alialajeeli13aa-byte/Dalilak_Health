"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import type { ActionResult } from "@/types/domain";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { translateMessage } from "@/i18n";
import { Button } from "@/components/ui/button";
import { compressImage } from "@/lib/image";
import { cn } from "@/lib/utils";

/** رفع صورة واحدة (شعار، غلاف، صورة طبيب) مع ضغطها قبل الإرسال */
export function ImageUpload({
  label,
  value,
  onUpload,
  maxDimension,
  aspect = "square",
}: {
  label: string;
  value: string | null;
  onUpload: (dataUrl: string | null) => Promise<ActionResult>;
  maxDimension?: number;
  aspect?: "square" | "wide";
}) {
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handle(file: File | undefined) {
    if (!file) return;
    setError(null);
    startTransition(async () => {
      try {
        const dataUrl = await compressImage(file, { maxDimension });
        const result = await onUpload(dataUrl);
        if (result.ok) setPreview(dataUrl);
        else setError(result.error);
      } catch (e) {
        // أخطاء الضغط مفاتيح في t.image
        const key = e instanceof Error ? e.message : "";
        setError(key === "notImage" || key === "unsupported" || key === "tooLarge" || key === "readFailed" ? t.image[key] : "generic");
      } finally {
        if (input.current) input.current.value = "";
      }
    });
  }

  function remove() {
    startTransition(async () => {
      const result = await onUpload(null);
      if (result.ok) setPreview(null);
      else setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-base font-medium">{label}</span>
      <div className="flex flex-wrap items-center gap-3">
        <div
          className={cn(
            "relative overflow-hidden rounded-card border border-line bg-muted",
            aspect === "wide" ? "aspect-[16/7] w-full max-w-md" : "size-24",
          )}
        >
          {preview ? (
            <Image src={preview} alt="" fill unoptimized className="object-cover" sizes="448px" />
          ) : (
            <span className="flex size-full items-center justify-center text-ink-muted">
              <ImagePlus aria-hidden className="size-6" />
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" disabled={pending} onClick={() => input.current?.click()}>
            {pending ? t.image.uploading : preview ? t.image.change : t.image.upload}
          </Button>
          {preview && (
            <Button type="button" variant="ghost" size="icon" disabled={pending} onClick={remove} aria-label={fmt(t.image.remove, { label })}>
              <Trash2 aria-hidden />
            </Button>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => handle(e.target.files?.[0])}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {translateMessage(t, error)}
        </p>
      )}
    </div>
  );
}
