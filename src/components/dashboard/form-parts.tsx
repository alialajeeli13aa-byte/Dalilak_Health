"use client";

import type { ReactNode } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { translateMessage } from "@/i18n";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** حقل: عنوان + محتوى + رسالة خطأ مربوطة بـ aria-describedby. الخطأ مفتاح رسالة أو نص جاهز */
export function Field({
  id,
  label,
  error,
  hint,
  children,
  className,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id} className="text-[0.9375rem] font-medium">
        {label}
      </Label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-sm text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {translateMessage(t, error)}
        </p>
      )}
    </div>
  );
}

/** خصائص الوصول للحقل حسب حالة الخطأ */
export function fieldA11y(id: string, error?: string, hint?: string) {
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : undefined,
  } as const;
}

/** رسالة نتيجة النموذج. النص مفتاح رسالة (يُترجم) أو نص جاهز */
export function FormMessage({ status }: { status: { ok: boolean; message: string } | null }) {
  const { t } = useI18n();
  if (!status) return null;
  return (
    <p
      role={status.ok ? "status" : "alert"}
      className={cn(
        "flex items-start gap-2 rounded-lg border p-3 text-sm",
        status.ok ? "border-open/30 bg-open/10 text-open-text" : "border-destructive/30 bg-destructive/10 text-destructive",
      )}
    >
      {status.ok ? (
        <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
      ) : (
        <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      )}
      {translateMessage(t, status.message)}
    </p>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex max-w-2xl flex-col gap-1.5">
        <h1 className="text-[1.75rem] leading-tight font-bold">{title}</h1>
        {description && <p className="text-ink-muted">{description}</p>}
      </div>
      {actions}
    </header>
  );
}

export function Panel({
  title,
  description,
  children,
  className,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col gap-4 rounded-card border border-line bg-surface shadow-card p-4 md:p-6", className)}>
      {(title || description) && (
        <div className="flex flex-col gap-1">
          {title && <h2 className="text-lg font-semibold">{title}</h2>}
          {description && <p className="text-sm text-ink-muted">{description}</p>}
        </div>
      )}
      {children}
    </section>
  );
}
