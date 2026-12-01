"use client";

import { useMemo, useState, useTransition } from "react";
import type { Service } from "@/types/domain";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMessage, Panel } from "@/components/dashboard/form-parts";
import { normalizeArabic } from "@/lib/arabic";
import { saveServicesAction } from "@/actions/dashboard";

export function ServicesForm({ services, initial }: { services: Service[]; initial: string[] }) {
  const { t } = useI18n();
  const S = t.dashboard.services;
  const [selected, setSelected] = useState(() => new Set(initial));
  const [filter, setFilter] = useState("");
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const shown = useMemo(() => {
    const q = normalizeArabic(filter);
    return q ? services.filter((s) => normalizeArabic(s.name).includes(q) || s.nameEn.toLowerCase().includes(q)) : services;
  }, [services, filter]);

  function toggle(id: string, on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function save() {
    setStatus(null);
    startTransition(async () => {
      try {
        const r = await saveServicesAction([...selected]);
        setStatus(r.ok ? { ok: true, message: S.saved } : { ok: false, message: r.error });
      } catch {
        setStatus({ ok: false, message: "network" });
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-primary">
            {fmt(S.selected, { n: selected.size })}
          </p>
          <div className="w-full sm:w-64">
            <Label htmlFor="svc-filter" className="sr-only">
              {S.filterLabel}
            </Label>
            <Input id="svc-filter" type="search" placeholder={S.filter} value={filter} onChange={(e) => setFilter(e.target.value)} />
          </div>
        </div>
        {shown.length === 0 ? (
          <p className="text-ink-muted">{S.none}</p>
        ) : (
          <ul className="grid gap-1 sm:grid-cols-2">
            {shown.map((s) => (
              <li key={s.id}>
                <label htmlFor={`svc-${s.id}`} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-muted">
                  <Checkbox id={`svc-${s.id}`} checked={selected.has(s.id)} onCheckedChange={(v) => toggle(s.id, v === true)} />
                  {s.name}
                </label>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <div className="flex flex-col gap-3">
        <FormMessage status={status} />
        <Button size="lg" onClick={save} disabled={pending} className="self-start">
          {pending ? t.common.saving : t.common.save}
        </Button>
      </div>
    </div>
  );
}
