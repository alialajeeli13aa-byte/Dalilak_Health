"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import type { z } from "zod";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { translateMessage } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, fieldA11y, FormMessage } from "@/components/dashboard/form-parts";
import { zodResolver } from "@/lib/forms";
import { useActionSubmit } from "@/lib/use-action-form";
import { subscriptionSchema, type SubscriptionInput } from "@/lib/validation";
import { cancelSubscriptionAction, createSubscriptionAction } from "@/actions/admin";

type Output = z.output<typeof subscriptionSchema>;

export function SubscriptionForm({
  facilities,
  plans,
  defaultFacility,
}: {
  facilities: { id: string; name: string }[];
  plans: { id: string; name: string; priceLyd: number }[];
  defaultFacility: string;
}) {
  const { t } = useI18n();
  const S = t.admin.subscriptions;
  const router = useRouter();
  const form = useForm<SubscriptionInput, unknown, Output>({
    resolver: zodResolver(subscriptionSchema),
    defaultValues: { facilityId: defaultFacility, planId: plans[0]?.id ?? "", months: 12, paymentRef: "", notes: "" },
  });
  const { onSubmit, pending, status } = useActionSubmit(form, createSubscriptionAction, S.activated, () => {
    form.reset({ ...form.getValues(), paymentRef: "", notes: "" });
    router.refresh();
  });
  const e = form.formState.errors;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Field id="facilityId" label={S.facility} error={e.facilityId?.message}>
          <Controller
            control={form.control}
            name="facilityId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger {...fieldA11y("facilityId", e.facilityId?.message)} className="w-full">
                  <SelectValue placeholder={S.chooseFacility} />
                </SelectTrigger>
                <SelectContent>
                  {facilities.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>
        <Field id="planId" label={S.plan} error={e.planId?.message}>
          <Controller
            control={form.control}
            name="planId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger {...fieldA11y("planId", e.planId?.message)} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {plans.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} — {fmt(S.perMonth, { n: p.priceLyd })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>
        <Field id="months" label={S.months} error={e.months?.message}>
          <Input {...fieldA11y("months", e.months?.message)} type="number" min={1} max={24} dir="ltr" {...form.register("months", { valueAsNumber: true })} />
        </Field>
        <Field id="paymentRef" label={S.paymentRef} error={e.paymentRef?.message}>
          <Input {...fieldA11y("paymentRef", e.paymentRef?.message)} dir="ltr" {...form.register("paymentRef")} />
        </Field>
      </div>
      <Field id="notes" label={S.notes} error={e.notes?.message}>
        <Input {...fieldA11y("notes", e.notes?.message)} {...form.register("notes")} />
      </Field>
      <FormMessage status={status} />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? S.activating : S.activate}
      </Button>
    </form>
  );
}

export function CancelSubscriptionButton({ id }: { id: string }) {
  const { t } = useI18n();
  const S = t.admin.subscriptions;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!confirming) {
    return (
      <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}>
        {S.cancel}
      </Button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm">{S.confirmCancel}</span>
      <Button
        size="sm"
        variant="destructive"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            try {
              const r = await cancelSubscriptionAction(id);
              if (!r.ok) setError(r.error);
              router.refresh();
            } catch {
              setError("network");
            }
          })
        }
      >
        {S.doCancel}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
        {S.back}
      </Button>
      {error && (
        <span role="alert" className="text-sm text-destructive">
          {translateMessage(t, error)}
        </span>
      )}
    </div>
  );
}
