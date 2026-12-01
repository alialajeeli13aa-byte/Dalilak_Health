"use client";

import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import type { z } from "zod";
import type { City } from "@/types/domain";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { translateMessage } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, fieldA11y, FormMessage, Panel } from "@/components/dashboard/form-parts";
import { ImageUpload } from "@/components/dashboard/image-upload";
import { LocationField } from "@/components/dashboard/location-field";
import { zodResolver } from "@/lib/forms";
import { ACTIVE_FACILITY_TYPES } from "@/lib/strings";
import { useActionSubmit } from "@/lib/use-action-form";
import { profileSchema, type ProfileInput } from "@/lib/validation";
import { saveProfileAction, setFacilityImageAction } from "@/actions/dashboard";

type Output = z.output<typeof profileSchema>;

export function ProfileForm({
  cities,
  initial,
  logo,
  coverImage,
}: {
  cities: City[];
  initial: ProfileInput;
  logo: string | null;
  coverImage: string | null;
}) {
  const { t } = useI18n();
  const P = t.dashboard.profile;
  const form = useForm<ProfileInput, unknown, Output>({ resolver: zodResolver(profileSchema), defaultValues: initial });
  const phones = useFieldArray({ control: form.control, name: "phones" });
  const { onSubmit, pending, status } = useActionSubmit(form, saveProfileAction, t.common.saved, () =>
    form.reset(form.getValues()),
  );
  const e = form.formState.errors;
  const [lat, lng, type] = useWatch({ control: form.control, name: ["lat", "lng", "type"] });

  function moveToCity(cityId: string) {
    const city = cities.find((c) => c.id === cityId);
    if (city) {
      form.setValue("lat", city.lat, { shouldDirty: true });
      form.setValue("lng", city.lng, { shouldDirty: true });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        <Panel title={P.basics}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="name" label={P.name} error={e.name?.message}>
              <Input {...fieldA11y("name", e.name?.message)} {...form.register("name")} />
            </Field>
            <Field id="nameEn" label={`${P.nameEn} (${t.common.optional})`} error={e.nameEn?.message}>
              <Input {...fieldA11y("nameEn", e.nameEn?.message)} dir="ltr" lang="en" {...form.register("nameEn")} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="type" label={P.type} error={e.type?.message}>
              <Controller
                control={form.control}
                name="type"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger {...fieldA11y("type", e.type?.message)} className="w-full">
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
            <Field id="cityId" label={P.city} error={e.cityId?.message}>
              <Controller
                control={form.control}
                name="cityId"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) => {
                      field.onChange(v);
                      moveToCity(v);
                    }}
                  >
                    <SelectTrigger {...fieldA11y("cityId", e.cityId?.message)} className="w-full">
                      <SelectValue />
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
          </div>
          <Field id="description" label={P.descriptionField} hint={P.descriptionHint} error={e.description?.message}>
            <Textarea {...fieldA11y("description", e.description?.message, "hint")} rows={4} {...form.register("description")} />
          </Field>
        </Panel>

        <Panel title={P.contact}>
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 text-[0.9375rem] font-medium">{P.phonesLegend}</legend>
            {phones.fields.map((field, i) => {
              const err = e.phones?.[i]?.value?.message;
              return (
                <div key={field.id} className="flex items-start gap-2">
                  <div className="flex flex-1 flex-col gap-1">
                    <Input
                      {...fieldA11y(`phone-${i}`, err)}
                      aria-label={fmt(P.phoneN, { n: i + 1 })}
                      type="tel"
                      inputMode="tel"
                      dir="ltr"
                      placeholder="091 234 5678"
                      {...form.register(`phones.${i}.value`)}
                    />
                    {err && (
                      <p id={`phone-${i}-error`} role="alert" className="text-sm text-destructive">
                        {translateMessage(t, err)}
                      </p>
                    )}
                  </div>
                  {phones.fields.length > 1 && (
                    <Button type="button" variant="ghost" size="icon" onClick={() => phones.remove(i)} aria-label={fmt(P.removePhone, { n: i + 1 })}>
                      <Trash2 aria-hidden />
                    </Button>
                  )}
                </div>
              );
            })}
            {e.phones?.message && (
              <p role="alert" className="text-sm text-destructive">
                {translateMessage(t, e.phones.message)}
              </p>
            )}
            {phones.fields.length < 5 && (
              <Button type="button" variant="outline" className="self-start" onClick={() => phones.append({ value: "" })}>
                <Plus aria-hidden />
                {P.addPhone}
              </Button>
            )}
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="whatsapp" label={P.whatsapp} error={e.whatsapp?.message}>
              <Input {...fieldA11y("whatsapp", e.whatsapp?.message)} type="tel" inputMode="tel" dir="ltr" placeholder="091 234 5678" {...form.register("whatsapp")} />
            </Field>
            <Field id="email" label={P.email} error={e.email?.message}>
              <Input {...fieldA11y("email", e.email?.message)} type="email" dir="ltr" {...form.register("email")} />
            </Field>
          </div>
        </Panel>

        <Panel title={P.addressSection}>
          <Field id="address" label={P.address} hint={P.addressHint} error={e.address?.message}>
            <Input {...fieldA11y("address", e.address?.message, "hint")} {...form.register("address")} />
          </Field>
          <div className="flex flex-col gap-2">
            <p className="text-[0.9375rem] font-medium">{P.mapTitle}</p>
            <LocationField
              lat={lat}
              lng={lng}
              type={type}
              error={e.lat?.message ?? e.lng?.message}
              onChange={(p) => {
                form.setValue("lat", p.lat, { shouldDirty: true, shouldValidate: true });
                form.setValue("lng", p.lng, { shouldDirty: true, shouldValidate: true });
              }}
            />
          </div>
        </Panel>

        <div className="sticky bottom-0 z-10 -mx-4 flex flex-col gap-3 border-t border-line bg-background/95 px-4 py-3 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:p-0">
          <FormMessage status={status} />
          <Button type="submit" size="lg" disabled={pending} className="md:self-start">
            {pending ? t.common.saving : t.common.save}
          </Button>
        </div>
      </form>

      <Panel title={P.images}>
        <ImageUpload label={P.logo} value={logo} maxDimension={512} onUpload={(d) => setFacilityImageAction("logo", d)} />
        <ImageUpload label={P.cover} value={coverImage} aspect="wide" onUpload={(d) => setFacilityImageAction("coverImage", d)} />
      </Panel>
    </div>
  );
}
