"use client";

import { AlertTriangle } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { Button } from "@/components/ui/button";

export function ErrorState({ reset, message }: { reset?: () => void; message?: string }) {
  const { t } = useI18n();
  return (
    <div role="alert" className="flex flex-col items-start gap-4 rounded-card border border-line bg-surface shadow-card p-6">
      <span className="grid size-11 place-items-center rounded-full bg-muted text-ink-muted">
        <AlertTriangle aria-hidden className="size-5" />
      </span>
      <h1 className="text-xl font-semibold">{t.errorPage.title}</h1>
      <p className="text-ink-muted">{message ?? t.errorPage.body}</p>
      {reset && <Button onClick={reset}>{t.common.retry}</Button>}
    </div>
  );
}
