"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { CalendarDays, Pencil, Plane, Plus, Trash2 } from "lucide-react";
import type { z } from "zod";
import type { Specialty } from "@/types/domain";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Field, fieldA11y, FormMessage } from "@/components/dashboard/form-parts";
import { formatDateRange } from "@/lib/arabic";
import { zodResolver } from "@/lib/forms";
import { addDays } from "@/lib/hours";
import { useActionSubmit } from "@/lib/use-action-form";
import { cn } from "@/lib/utils";
import { visitSchema, type VisitInput } from "@/lib/validation";
import { deleteVisitAction, saveVisitAction } from "@/actions/dashboard";

export type VisitRow = {
  id: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  startsOn: string;
  endsOn: string;
  visitingFrom: string;
  note: string;
  past: boolean;
};
type Output = z.output<typeof visitSchema>;

export function VisitsManager({
  visits,
  knownDoctors,
  specialties,
  today,
}: {
  visits: VisitRow[];
  knownDoctors: { id: string; label: string }[];
  specialties: Specialty[];
  today: string;
}) {
  const { t, locale } = useI18n();
  const V = t.dashboard.visits;
  const router = useRouter();
  const [editing, setEditing] = useState<VisitRow | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function remove(v: VisitRow) {
    if (!window.confirm(fmt(V.confirmDelete, { name: v.doctorName }))) return;
    startTransition(async () => {
      try {
        const r = await deleteVisitAction(v.id);
        if (!r.ok) setError(r.error);
        router.refresh();
      } catch {
        setError("network");
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <Button className="self-start" onClick={() => setEditing("new")}>
        <Plus aria-hidden />
        {V.add}
      </Button>
      {error && <FormMessage status={{ ok: false, message: error }} />}

      {visits.length === 0 ? (
        <div className="flex flex-col items-start gap-2 rounded-card border border-dashed border-line bg-surface p-6">
          <span className="grid size-11 place-items-center rounded-full bg-primary-soft text-primary">
            <Plane aria-hidden className="size-5 rtl:-scale-x-100" />
          </span>
          <p className="text-ink-muted">{V.empty}</p>
        </div>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {visits.map((v) => (
            <li key={v.id} className={cn("flex gap-3 rounded-card border border-line bg-surface shadow-card p-4", v.past && "opacity-60")}>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="font-semibold">
                  {t.common.doctorPrefix} {v.doctorName}
                  {v.past && <span className="ms-2 rounded-full bg-muted px-2 text-xs text-ink-muted">{V.ended}</span>}
                </p>
                <p className="text-sm text-ink-muted">
                  {v.specialty}
                  {v.visitingFrom ? fmt(V.comingFrom, { place: v.visitingFrom }) : ""}
                </p>
                <p className="flex items-center gap-1.5 text-sm font-medium">
                  <CalendarDays aria-hidden className="size-4 text-ink-muted" />
                  {formatDateRange(v.startsOn, v.endsOn, locale)}
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-1">
                <Button variant="ghost" size="icon" onClick={() => setEditing(v)} aria-label={fmt(V.editAria, { name: v.doctorName })}>
                  <Pencil aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => remove(v)}
                  disabled={pending}
                  aria-label={fmt(V.deleteAria, { name: v.doctorName })}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          {editing !== null && (
            <VisitForm
              key={editing === "new" ? "new" : editing.id}
              visit={editing === "new" ? null : editing}
              knownDoctors={knownDoctors}
              specialties={specialties}
              today={today}
              onDone={() => {
                setEditing(null);
                router.refresh();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function VisitForm({
  visit,
  knownDoctors,
  specialties,
  today,
  onDone,
}: {
  visit: VisitRow | null;
  knownDoctors: { id: string; label: string }[];
  specialties: Specialty[];
  today: string;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const V = t.dashboard.visits;
  const form = useForm<VisitInput, unknown, Output>({
    resolver: zodResolver(visitSchema),
    defaultValues: visit
      ? {
          doctorMode: "existing",
          existingDoctorId: visit.doctorId,
          fullName: "",
          fullNameEn: "",
          specialtyId: "",
          title: "",
          startsOn: visit.startsOn,
          endsOn: visit.endsOn,
          visitingFrom: visit.visitingFrom,
          note: visit.note,
        }
      : {
          doctorMode: "new",
          existingDoctorId: "",
          fullName: "",
          fullNameEn: "",
          specialtyId: "",
          title: "",
          startsOn: addDays(today, 7),
          endsOn: addDays(today, 10),
          visitingFrom: "",
          note: "",
        },
  });
  const mode = useWatch({ control: form.control, name: "doctorMode" });
  const { onSubmit, pending, status } = useActionSubmit(form, (d) => saveVisitAction(visit?.id ?? null, d), t.common.saved, onDone);
  const e = form.formState.errors;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{visit ? V.formEdit : V.formNew}</DialogTitle>
        <DialogDescription>{V.formHint}</DialogDescription>
      </DialogHeader>

      {!visit && knownDoctors.length > 0 && (
        <Controller
          control={form.control}
          name="doctorMode"
          render={({ field }) => (
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={V.doctor}>
              {(["new", "existing"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={field.value === m}
                  onClick={() => field.onChange(m)}
                  className={cn(
                    "h-11 rounded-lg border text-sm font-medium",
                    field.value === m ? "border-primary bg-primary-soft text-primary" : "border-line hover:bg-muted",
                  )}
                >
                  {m === "new" ? V.modeNew : V.modeExisting}
                </button>
              ))}
            </div>
          )}
        />
      )}

      {mode === "existing" ? (
        <Field id="existingDoctorId" label={V.doctor} error={e.existingDoctorId?.message}>
          <Controller
            control={form.control}
            name="existingDoctorId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} disabled={Boolean(visit)}>
                <SelectTrigger {...fieldA11y("existingDoctorId", e.existingDoctorId?.message)} className="w-full">
                  <SelectValue placeholder={V.chooseDoctor} />
                </SelectTrigger>
                <SelectContent>
                  {knownDoctors.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="fullName" label={V.name} error={e.fullName?.message}>
            <Input {...fieldA11y("fullName", e.fullName?.message)} {...form.register("fullName")} />
          </Field>
          <Field id="fullNameEn" label={t.dashboard.doctors.fullNameEn} error={e.fullNameEn?.message}>
            <Input {...fieldA11y("fullNameEn", e.fullNameEn?.message)} dir="ltr" lang="en" {...form.register("fullNameEn")} />
          </Field>
          <Field id="specialtyId" label={t.dashboard.doctors.specialty} error={e.specialtyId?.message}>
            <Controller
              control={form.control}
              name="specialtyId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger {...fieldA11y("specialtyId", e.specialtyId?.message)} className="w-full">
                    <SelectValue placeholder={t.dashboard.doctors.chooseSpecialty} />
                  </SelectTrigger>
                  <SelectContent>
                    {specialties.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          <Field id="title" label={t.dashboard.doctors.titleField} error={e.title?.message}>
            <Input {...fieldA11y("title", e.title?.message)} placeholder={V.titlePlaceholder} {...form.register("title")} />
          </Field>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="startsOn" label={V.startsOn} error={e.startsOn?.message}>
          <Input {...fieldA11y("startsOn", e.startsOn?.message)} type="date" dir="ltr" min={visit ? undefined : today} {...form.register("startsOn")} />
        </Field>
        <Field id="endsOn" label={V.endsOn} error={e.endsOn?.message}>
          <Input {...fieldA11y("endsOn", e.endsOn?.message)} type="date" dir="ltr" min={visit ? undefined : today} {...form.register("endsOn")} />
        </Field>
        <Field id="visitingFrom" label={V.from} hint={V.fromHint} error={e.visitingFrom?.message} className="sm:col-span-2">
          <Input {...fieldA11y("visitingFrom", e.visitingFrom?.message, "hint")} {...form.register("visitingFrom")} />
        </Field>
      </div>
      <Field id="note" label={V.details} hint={V.detailsHint} error={e.note?.message}>
        <Textarea {...fieldA11y("note", e.note?.message, "hint")} rows={3} {...form.register("note")} />
      </Field>

      <FormMessage status={status?.ok ? null : status} />
      <DialogFooter>
        <Button type="submit" disabled={pending}>
          {pending ? t.common.saving : visit ? t.common.save : V.submitAdd}
        </Button>
      </DialogFooter>
    </form>
  );
}
