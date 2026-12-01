"use client";

import { Controller, useFieldArray, useForm, useWatch, type Control, type UseFormRegister, type FieldErrors } from "react-hook-form";
import { Copy, Plus, Trash2 } from "lucide-react";
import type { z } from "zod";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { translateMessage } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { FormMessage, Panel } from "@/components/dashboard/form-parts";
import { zodResolver } from "@/lib/forms";
import { toMinutes } from "@/lib/hours";
import { useActionSubmit } from "@/lib/use-action-form";
import { hoursSchema, type HoursInput } from "@/lib/validation";
import { saveHoursAction } from "@/actions/dashboard";

type Output = z.output<typeof hoursSchema>;

export function HoursForm({ initial }: { initial: HoursInput }) {
  const { t } = useI18n();
  const H = t.dashboard.hours;
  const form = useForm<HoursInput, unknown, Output>({ resolver: zodResolver(hoursSchema), defaultValues: initial });
  const { onSubmit, pending, status } = useActionSubmit(form, saveHoursAction, H.saved, () =>
    form.reset(form.getValues()),
  );
  const is24_7 = useWatch({ control: form.control, name: "is24_7" });

  /** نسخ ساعات السبت لبقية أيام الأسبوع (عدا الجمعة) */
  function copySaturday() {
    const sat = form.getValues("days.0");
    for (let d = 1; d <= 5; d++) {
      form.setValue(`days.${d}`, { day: d, closed: sat.closed, periods: sat.periods.map((p) => ({ ...p })) }, { shouldDirty: true });
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <Panel>
        <div className="flex min-h-11 items-center gap-3">
          <Controller
            control={form.control}
            name="is24_7"
            render={({ field }) => <Switch id="is24_7" checked={field.value} onCheckedChange={field.onChange} />}
          />
          <Label htmlFor="is24_7" className="text-base">
            {H.is24}
          </Label>
        </div>
      </Panel>

      {!is24_7 && (
        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="max-w-xl text-sm text-ink-muted">{H.help}</p>
            <Button type="button" variant="outline" size="sm" onClick={copySaturday}>
              <Copy aria-hidden />
              {H.copySaturday}
            </Button>
          </div>
          <ul className="flex flex-col divide-y divide-line">
            {t.days.map((name, day) => (
              <DayRow key={day} day={day} name={name} control={form.control} register={form.register} errors={form.formState.errors} />
            ))}
          </ul>
        </Panel>
      )}

      <div className="flex flex-col gap-3">
        <FormMessage status={status} />
        <Button type="submit" size="lg" disabled={pending} className="self-start">
          {pending ? t.common.saving : t.common.save}
        </Button>
      </div>
    </form>
  );
}

function DayRow({
  day,
  name,
  control,
  register,
  errors,
}: {
  day: number;
  name: string;
  control: Control<HoursInput, unknown, Output>;
  register: UseFormRegister<HoursInput>;
  errors: FieldErrors<HoursInput>;
}) {
  const { t } = useI18n();
  const H = t.dashboard.hours;
  const periods = useFieldArray({ control, name: `days.${day}.periods` });
  const closed = useWatch({ control, name: `days.${day}.closed` });
  const values = useWatch({ control, name: `days.${day}.periods` });
  const dayErrors = errors.days?.[day];

  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start">
      <div className="flex w-36 shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-start">
        <span className="font-semibold">{name}</span>
        <div className="flex min-h-11 items-center gap-2">
          <Controller
            control={control}
            name={`days.${day}.closed`}
            render={({ field }) => (
              <Checkbox
                id={`closed-${day}`}
                checked={field.value}
                onCheckedChange={(v) => {
                  field.onChange(v === true);
                  if (v !== true && periods.fields.length === 0) periods.append({ opensAt: "08:00", closesAt: "16:00" });
                }}
              />
            )}
          />
          <Label htmlFor={`closed-${day}`}>{H.closed}</Label>
        </div>
      </div>

      {!closed && (
        <div className="flex flex-1 flex-col gap-2">
          {periods.fields.map((field, i) => {
            const v = values?.[i];
            const overnight = v && v.opensAt && v.closesAt && toMinutes(v.closesAt) < toMinutes(v.opensAt);
            const err = dayErrors?.periods?.[i];
            return (
              <div key={field.id} className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Label htmlFor={`o-${day}-${i}`} className="sr-only">
                    {fmt(H.opensAria, { day: name, n: i + 1 })}
                  </Label>
                  <Input id={`o-${day}-${i}`} type="time" dir="ltr" className="w-32" {...register(`days.${day}.periods.${i}.opensAt`)} />
                  <span aria-hidden>{H.to}</span>
                  <Label htmlFor={`c-${day}-${i}`} className="sr-only">
                    {fmt(H.closesAria, { day: name, n: i + 1 })}
                  </Label>
                  <Input
                    id={`c-${day}-${i}`}
                    type="time"
                    dir="ltr"
                    className="w-32"
                    aria-invalid={err?.closesAt ? true : undefined}
                    {...register(`days.${day}.periods.${i}.closesAt`)}
                  />
                  <Button type="button" variant="ghost" size="icon" onClick={() => periods.remove(i)} aria-label={fmt(H.removePeriod, { n: i + 1, day: name })}>
                    <Trash2 aria-hidden />
                  </Button>
                  {overnight && <span className="text-sm text-ink-muted">{H.nextDay}</span>}
                </div>
                {(err?.opensAt?.message || err?.closesAt?.message) && (
                  <p role="alert" className="text-sm text-destructive">
                    {translateMessage(t, err?.opensAt?.message ?? err?.closesAt?.message)}
                  </p>
                )}
              </div>
            );
          })}
          {dayErrors?.periods?.message && (
            <p role="alert" className="text-sm text-destructive">
              {translateMessage(t, dayErrors.periods.message)}
            </p>
          )}
          {periods.fields.length < 4 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="self-start"
              onClick={() => periods.append({ opensAt: "16:00", closesAt: "21:00" })}
            >
              <Plus aria-hidden />
              {H.addPeriod}
            </Button>
          )}
        </div>
      )}
    </li>
  );
}
