"use client";

import { Controller, useForm } from "react-hook-form";
import type { z } from "zod";
import type { Plan, PlanFeatures } from "@/types/domain";
import { useI18n } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Field, fieldA11y, FormMessage, Panel } from "@/components/dashboard/form-parts";
import { zodResolver } from "@/lib/forms";
import { useActionSubmit } from "@/lib/use-action-form";
import { planSchema, type PlanInput } from "@/lib/validation";
import { updatePlanAction } from "@/actions/admin";

type Output = z.output<typeof planSchema>;
const BOOL_FEATURES: (keyof PlanFeatures)[] = ["doctors", "gallery", "featured", "analytics"];

export function PlanForm({ plan }: { plan: Plan }) {
  const { t } = useI18n();
  const P = t.admin.plans;
  const form = useForm<PlanInput, unknown, Output>({
    resolver: zodResolver(planSchema),
    defaultValues: { name: plan.name, nameEn: plan.nameEn, priceLyd: plan.priceLyd, features: { ...plan.features } },
  });
  const { onSubmit, pending, status } = useActionSubmit(form, (d) => updatePlanAction(plan.id, d), t.common.saved);
  const e = form.formState.errors;
  const p = (s: string) => `${plan.key}-${s}`;

  return (
    <Panel>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <p className="w-fit rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold tracking-wide text-ink-muted uppercase" dir="ltr">
          {plan.key}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Field id={p("name")} label={t.admin.catalog.name} error={e.name?.message}>
            <Input {...fieldA11y(p("name"), e.name?.message)} dir="rtl" lang="ar" {...form.register("name")} />
          </Field>
          <Field id={p("nameEn")} label={t.admin.catalog.nameEn} error={e.nameEn?.message}>
            <Input {...fieldA11y(p("nameEn"), e.nameEn?.message)} dir="ltr" lang="en" {...form.register("nameEn")} />
          </Field>
        </div>
        <Field id={p("price")} label={P.price} error={e.priceLyd?.message}>
          <Input
            {...fieldA11y(p("price"), e.priceLyd?.message)}
            type="number"
            min={0}
            dir="ltr"
            disabled={plan.key === "free"}
            {...form.register("priceLyd", { valueAsNumber: true })}
          />
        </Field>
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 font-medium">{P.features}</legend>
          {BOOL_FEATURES.map((k) => (
            <div key={k} className="flex min-h-11 items-center gap-2">
              <Controller
                control={form.control}
                name={`features.${k}` as `features.doctors`}
                render={({ field }) => (
                  <Checkbox id={p(k)} checked={Boolean(field.value)} onCheckedChange={(v) => field.onChange(v === true)} />
                )}
              />
              <Label htmlFor={p(k)}>{P.labels[k]}</Label>
            </div>
          ))}
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <Field id={p("maxd")} label={P.labels.max_doctors}>
            <Input id={p("maxd")} type="number" min={0} dir="ltr" {...form.register("features.max_doctors", { valueAsNumber: true })} />
          </Field>
          <Field id={p("maxp")} label={P.labels.max_photos}>
            <Input id={p("maxp")} type="number" min={0} dir="ltr" {...form.register("features.max_photos", { valueAsNumber: true })} />
          </Field>
        </div>
        <FormMessage status={status} />
        <Button type="submit" disabled={pending} className="self-start">
          {pending ? t.common.saving : t.common.save}
        </Button>
      </form>
    </Panel>
  );
}
