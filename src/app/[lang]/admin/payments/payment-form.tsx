"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { useI18n } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, fieldA11y, FormMessage } from "@/components/dashboard/form-parts";
import { zodResolver } from "@/lib/forms";
import { useActionSubmit } from "@/lib/use-action-form";
import { paymentSettingsSchema, type PaymentSettingsInput } from "@/lib/validation";
import { updatePaymentSettingsAction } from "@/actions/admin";

type Output = z.output<typeof paymentSettingsSchema>;

/** بيانات التحويل التي تظهر للمنشآت في خطوة الدفع عند طلب الباقة */
export function PaymentForm({ initial }: { initial: PaymentSettingsInput }) {
  const { t } = useI18n();
  const P = t.admin.payments;
  const router = useRouter();
  const form = useForm<PaymentSettingsInput, unknown, Output>({ resolver: zodResolver(paymentSettingsSchema), defaultValues: initial });
  const { onSubmit, pending, status } = useActionSubmit(form, updatePaymentSettingsAction, P.saved, () => router.refresh());
  const e = form.formState.errors;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="bankName" label={P.bankName} error={e.bankName?.message}>
          <Input {...fieldA11y("bankName", e.bankName?.message)} {...form.register("bankName")} />
        </Field>
        <Field id="accountHolder" label={P.accountHolder} error={e.accountHolder?.message}>
          <Input {...fieldA11y("accountHolder", e.accountHolder?.message)} {...form.register("accountHolder")} />
        </Field>
        <Field id="accountNumber" label={P.accountNumber} error={e.accountNumber?.message}>
          <Input {...fieldA11y("accountNumber", e.accountNumber?.message)} dir="ltr" {...form.register("accountNumber")} />
        </Field>
        <Field id="iban" label={P.iban} error={e.iban?.message}>
          <Input {...fieldA11y("iban", e.iban?.message)} dir="ltr" {...form.register("iban")} />
        </Field>
      </div>
      <Field id="instructions" label={P.instructions} hint={P.instructionsHint} error={e.instructions?.message}>
        <Textarea {...fieldA11y("instructions", e.instructions?.message, "hint")} rows={3} {...form.register("instructions")} />
      </Field>
      <FormMessage status={status} />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? t.common.saving : t.common.save}
      </Button>
    </form>
  );
}
