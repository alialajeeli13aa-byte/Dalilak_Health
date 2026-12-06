"use client";

import { Controller, useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { useI18n } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, fieldA11y, FormMessage } from "@/components/dashboard/form-parts";
import { DocumentField } from "@/components/dashboard/document-field";
import { LocationField } from "@/components/dashboard/location-field";
import { zodResolver } from "@/lib/forms";
import { ACTIVE_FACILITY_TYPES } from "@/lib/strings";
import { useActionSubmit } from "@/lib/use-action-form";
import { registerSchema, type RegisterInput } from "@/lib/validation";
import { registerAction } from "@/actions/auth";

type Output = z.output<typeof registerSchema>;

export function RegisterForm({ cities }: { cities: { id: string; name: string; lat: number; lng: number }[] }) {
  const { t, locale } = useI18n();
  const A = t.auth;
  const form = useForm<RegisterInput, unknown, Output>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      phone: "",
      facilityName: "",
      facilityType: "clinic",
      cityId: "",
      address: "",
      lat: Number.NaN,
      lng: Number.NaN,
      licenseNumber: "",
      licenseAuthority: "",
      licenseExpiresOn: "",
      licenseFile: "",
    },
  });
  const [cityId, lat, lng, facilityType] = useWatch({ control: form.control, name: ["cityId", "lat", "lng", "facilityType"] });
  const hasLocation = Number.isFinite(lat) && Number.isFinite(lng);
  const { onSubmit, pending, status } = useActionSubmit(form, (data) => registerAction(data, locale), "");
  const e = form.formState.errors;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-4 rounded-card border border-line bg-surface shadow-card p-5">
        <legend className="px-1 text-lg font-semibold">{A.facilitySection}</legend>
        <Field id="facilityName" label={A.facilityName} error={e.facilityName?.message}>
          <Input {...fieldA11y("facilityName", e.facilityName?.message)} {...form.register("facilityName")} />
        </Field>
        <Field id="facilityType" label={A.facilityType} error={e.facilityType?.message}>
          <Controller
            control={form.control}
            name="facilityType"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger {...fieldA11y("facilityType", e.facilityType?.message)} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ACTIVE_FACILITY_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {t.types[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>
        <Field id="cityId" label={A.city} error={e.cityId?.message}>
          <Controller
            control={form.control}
            name="cityId"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(v) => {
                  field.onChange(v);
                  // يبدأ الموقع من مركز المدينة، ثم يحدده المستخدم بدقة
                  const city = cities.find((c) => c.id === v);
                  if (city) {
                    form.setValue("lat", city.lat, { shouldValidate: form.formState.isSubmitted });
                    form.setValue("lng", city.lng, { shouldValidate: form.formState.isSubmitted });
                  }
                }}
              >
                <SelectTrigger {...fieldA11y("cityId", e.cityId?.message)} className="w-full">
                  <SelectValue placeholder={A.chooseCity} />
                </SelectTrigger>
                <SelectContent>
                  {cities.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>
        <Field id="address" label={A.address} hint={A.addressHint} error={e.address?.message}>
          <Input {...fieldA11y("address", e.address?.message, "hint")} {...form.register("address")} />
        </Field>
        <div className="flex flex-col gap-2">
          <p className="text-[0.9375rem] font-medium">{A.locationTitle}</p>
          {cityId && hasLocation ? (
            <LocationField
              lat={lat}
              lng={lng}
              type={facilityType}
              error={e.lat?.message ?? e.lng?.message}
              onChange={(p) => {
                form.setValue("lat", p.lat, { shouldValidate: true });
                form.setValue("lng", p.lng, { shouldValidate: true });
              }}
            />
          ) : (
            <p className={e.lat ? "text-sm text-destructive" : "text-sm text-ink-muted"} role={e.lat ? "alert" : undefined}>
              {A.chooseCityFirst}
            </p>
          )}
        </div>
      </fieldset>

      {/* الترخيص إجباري: لا تُفعَّل المنشأة قبل مراجعته */}
      <fieldset className="flex flex-col gap-4 rounded-card border border-line bg-surface shadow-card p-5">
        <legend className="px-1 text-lg font-semibold">{t.license.sectionTitle}</legend>
        <p className="-mt-1 rounded-lg bg-primary-soft px-3 py-2 text-sm text-primary">{t.license.sectionHint}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="licenseNumber" label={t.license.number} error={e.licenseNumber?.message}>
            <Input {...fieldA11y("licenseNumber", e.licenseNumber?.message)} dir="auto" {...form.register("licenseNumber")} />
          </Field>
          <Field id="licenseExpiresOn" label={t.license.expiresOn} error={e.licenseExpiresOn?.message}>
            <Input {...fieldA11y("licenseExpiresOn", e.licenseExpiresOn?.message)} type="date" dir="ltr" {...form.register("licenseExpiresOn")} />
          </Field>
        </div>
        <Field id="licenseAuthority" label={t.license.authority} hint={t.license.authorityHint} error={e.licenseAuthority?.message}>
          <Input {...fieldA11y("licenseAuthority", e.licenseAuthority?.message, "hint")} {...form.register("licenseAuthority")} />
        </Field>
        <Controller
          control={form.control}
          name="licenseFile"
          render={({ field }) => (
            <DocumentField
              id="licenseFile"
              label={t.license.file}
              value={field.value}
              onChange={(v) => field.onChange(v)}
              error={e.licenseFile?.message}
            />
          )}
        />
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-card border border-line bg-surface shadow-card p-5">
        <legend className="px-1 text-lg font-semibold">{A.ownerSection}</legend>
        <Field id="fullName" label={A.fullName} error={e.fullName?.message}>
          <Input {...fieldA11y("fullName", e.fullName?.message)} autoComplete="name" {...form.register("fullName")} />
        </Field>
        <Field id="phone" label={A.phone} hint={A.phoneHint} error={e.phone?.message}>
          <Input
            {...fieldA11y("phone", e.phone?.message, "hint")}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            placeholder="091 234 5678"
            {...form.register("phone")}
          />
        </Field>
        <Field id="email" label={A.email} error={e.email?.message}>
          <Input {...fieldA11y("email", e.email?.message)} type="email" autoComplete="email" dir="ltr" {...form.register("email")} />
        </Field>
        <Field id="password" label={A.password} hint={A.passwordHint} error={e.password?.message}>
          <PasswordInput
            {...fieldA11y("password", e.password?.message, "hint")}
            autoComplete="new-password"
            {...form.register("password")}
          />
        </Field>
      </fieldset>

      <FormMessage status={status?.ok ? null : status} />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? A.submitting : A.submit}
      </Button>
    </form>
  );
}
