"use client";

import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import type { z } from "zod";
import { useI18n } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DocumentField } from "@/components/dashboard/document-field";
import { Field, fieldA11y, FormMessage } from "@/components/dashboard/form-parts";
import { zodResolver } from "@/lib/forms";
import { useActionSubmit } from "@/lib/use-action-form";
import { licenseSchema, type LicenseInput } from "@/lib/validation";
import { submitLicenseAction } from "@/actions/dashboard";

type Output = z.output<typeof licenseSchema>;

const EMPTY: LicenseInput = { number: "", authority: "", expiresOn: "", file: "" };

export function LicenseForm() {
  const { t } = useI18n();
  const L = t.license;
  const router = useRouter();
  const form = useForm<LicenseInput, unknown, Output>({ resolver: zodResolver(licenseSchema), defaultValues: EMPTY });
  const { onSubmit, pending, status } = useActionSubmit(form, submitLicenseAction, L.submitted, () => {
    form.reset(EMPTY);
    router.refresh();
  });
  const e = form.formState.errors;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="number" label={L.number} error={e.number?.message}>
          <Input {...fieldA11y("number", e.number?.message)} dir="auto" {...form.register("number")} />
        </Field>
        <Field id="expiresOn" label={L.expiresOn} error={e.expiresOn?.message}>
          <Input {...fieldA11y("expiresOn", e.expiresOn?.message)} type="date" dir="ltr" {...form.register("expiresOn")} />
        </Field>
      </div>
      <Field id="authority" label={L.authority} hint={L.authorityHint} error={e.authority?.message}>
        <Input {...fieldA11y("authority", e.authority?.message, "hint")} {...form.register("authority")} />
      </Field>
      <Controller
        control={form.control}
        name="file"
        render={({ field }) => (
          <DocumentField id="file" label={L.file} value={field.value} onChange={field.onChange} error={e.file?.message} />
        )}
      />
      <FormMessage status={status} />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? L.submitting : L.submit}
      </Button>
    </form>
  );
}
