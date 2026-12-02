"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, KeyRound, MoreVertical, PauseCircle } from "lucide-react";
import type { ActionResult, FacilityStatus } from "@/types/domain";
import { Link } from "@/i18n/link";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { translateMessage } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { facilityPath } from "@/lib/links";
import { manageFacilityAction, resetOwnerPasswordAction, setFlagsAction, setStatusAction } from "@/actions/admin";

/** licensed: للمنشأة ترخيص مقبول وساري — شرط التفعيل */
type Row = { id: string; slug: string; name: string; status: FacilityStatus; isFeatured: boolean; licensed: boolean };

export function FacilityRowActions({ facility }: { facility: Row }) {
  const { t, locale } = useI18n();
  const F = t.admin.facilities;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [temp, setTemp] = useState<{ email: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);

  function resetPassword() {
    if (!window.confirm(fmt(F.resetConfirm, { name: facility.name }))) return;
    setError(null);
    startTransition(async () => {
      try {
        const r = await resetOwnerPasswordAction(facility.id);
        if (r.ok) setTemp(r.data);
        else setError(r.error);
      } catch {
        setError("network");
      }
    });
  }

  function run(fn: () => Promise<ActionResult>) {
    setError(null);
    startTransition(async () => {
      try {
        const r = await fn();
        if (!r.ok) setError(r.error);
        router.refresh();
      } catch {
        setError("network");
      }
    });
  }

  return (
    <div className="flex flex-col items-start gap-1 lg:items-end">
      <div className="flex flex-wrap gap-2">
        {facility.status !== "active" && (
          <Button
            size="sm"
            disabled={pending || !facility.licensed}
            title={facility.licensed ? undefined : t.license.approveFirst}
            onClick={() => run(() => setStatusAction(facility.id, "active"))}
          >
            {facility.status === "pending" ? F.approve : F.reactivate}
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label={F.more} disabled={pending}>
              <MoreVertical aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => run(() => setFlagsAction(facility.id, { isFeatured: !facility.isFeatured }))}>
              {facility.isFeatured ? F.unfeature : F.feature}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => startTransition(() => manageFacilityAction(facility.id, locale))}>{F.manage}</DropdownMenuItem>
            {facility.status === "active" && (
              <DropdownMenuItem asChild>
                <Link href={facilityPath(facility.slug)} target="_blank">
                  {t.common.publicPage}
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem asChild>
              <Link href={`/admin/subscriptions?facility=${facility.id}`}>{F.subscriptions}</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={resetPassword}>
              <KeyRound aria-hidden /> {F.resetPassword}
            </DropdownMenuItem>
            {facility.status === "active" && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => {
                    if (window.confirm(fmt(F.suspendConfirm, { name: facility.name }))) {
                      run(() => setStatusAction(facility.id, "suspended"));
                    }
                  }}
                >
                  <PauseCircle aria-hidden /> {F.suspend}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {facility.status !== "active" && !facility.licensed && (
        <p className="text-xs text-ink-muted">{t.license.approveFirst}</p>
      )}
      <Dialog
        open={temp !== null}
        onOpenChange={(o) => {
          if (!o) {
            setTemp(null);
            setCopied(false);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{F.resetTitle}</DialogTitle>
            <DialogDescription>{temp && fmt(F.resetBody, { email: temp.email })}</DialogDescription>
          </DialogHeader>
          {temp && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 p-3">
              <code dir="ltr" className="text-lg font-bold tracking-wide select-all">
                {temp.password}
              </code>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(temp.password);
                    setCopied(true);
                  } catch {
                    // النسخ غير متاح على http من عنوان الشبكة؛ النص قابل للتحديد يدوياً
                  }
                }}
              >
                {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
                {copied ? t.requests.copied : t.requests.copy}
              </Button>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setTemp(null)}>{t.common.close}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {translateMessage(t, error)}
        </p>
      )}
    </div>
  );
}
