"use client";

import { useTransition } from "react";
import { useI18n } from "@/i18n/client";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { switchFacilityAction } from "@/actions/dashboard";

export function FacilitySwitcher({ facilities, current }: { facilities: { id: string; name: string }[]; current: string }) {
  const { t, locale } = useI18n();
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface shadow-card p-3">
      <Label htmlFor="facility-switch">{t.dashboard.home.currentFacility}</Label>
      <Select
        value={current}
        disabled={pending}
        onValueChange={(id) => startTransition(() => switchFacilityAction(id, locale))}
      >
        <SelectTrigger id="facility-switch" className="min-w-56">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {facilities.map((f) => (
            <SelectItem key={f.id} value={f.id}>
              {f.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
