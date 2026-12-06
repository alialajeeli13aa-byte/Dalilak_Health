"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ArrowLeft, Check } from "lucide-react";
import type { z } from "zod";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, fieldA11y, FormMessage } from "@/components/dashboard/form-parts";
import { DocumentField } from "@/components/dashboard/document-field";
import { LocationField } from "@/components/dashboard/location-field";
import { zodResolver } from "@/lib/forms";
import { cn } from "@/lib/utils";
import { ACTIVE_FACILITY_TYPES } from "@/lib/strings";
import { useActionSubmit } from "@/lib/use-action-form";
import { registerSchema, type RegisterInput } from "@/lib/validation";
import { registerAction } from "@/actions/auth";

type Output = z.output<typeof registerSchema>;

/** التسجيل على ثلاث خطوات: المنشأة ← الترخيص ← الحساب. كل خطوة تُتحقق حقولها قبل الانتقال */
const STEP_FIELDS = [
  ["facilityName", "facilityType", "cityId", "address", "lat", "lng"],
  ["licenseNumber", "licenseAuthority", "licenseExpiresOn", "licenseFile"],
  ["fullName", "phone", "email", "password"],
] as const satisfies readonly (readonly (keyof RegisterInput)[])[];
const LAST_STEP = STEP_FIELDS.length - 1;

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
  const [cityId, lat, lng, facilityType] = useWatch({
    control: form.control,
    name: ["cityId", "lat", "lng", "facilityType"],
  });
  const hasLocation = Number.isFinite(lat) && Number.isFinite(lng);
  const { onSubmit, pending, status } = useActionSubmit(form, (data) => registerAction(data, locale), "");
  const e = form.formState.errors;
  const R = A.registerSteps;
  const stepTitles = [A.facilitySection, t.license.sectionTitle, A.ownerSection];

  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(step);

  // بعد تغيير الخطوة: التركيز على عنوانها (لقارئ الشاشة) وأعلى النموذج في الشاشة
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    heading.current?.focus({ preventScroll: true });
    heading.current?.closest("form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step]);

  // خطأ في خطوة سابقة (تحقق الإرسال أو رد السيرفر) يرجع المستخدم إليها — يُحسب أثناء العرض
  const { submitCount } = form.formState;
  const [seen, setSeen] = useState({ submitCount, status });
  if (seen.submitCount !== submitCount || seen.status !== status) {
    setSeen({ submitCount, status });
    const first = STEP_FIELDS.findIndex((fields) => fields.some((f) => e[f]));
    if (first !== -1 && first < step) setStep(first);
  }

  const goTo = (target: number) => setStep(target);
  const next = async () => {
    if (await form.trigger([...STEP_FIELDS[step]])) goTo(step + 1);
  };
  // Enter في خطوة غير الأخيرة ينقل للخطوة التالية بدل الإرسال
  const submit = (event: FormEvent<HTMLFormElement>) => {
    if (step < LAST_STEP) {
      event.preventDefault();
      void next();
      return;
    }
    void onSubmit(event);
  };

  const card = "flex flex-col gap-4 rounded-card border border-line bg-surface shadow-card p-5";
  const stepHeading = (
    <div className="flex flex-col gap-0.5">
      <p className="text-sm font-medium text-ink-muted">{fmt(R.stepOf, { n: step + 1, total: LAST_STEP + 1 })}</p>
      <h2 ref={heading} tabIndex={-1} className="text-lg font-semibold outline-none">
        {stepTitles[step]}
      </h2>
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="flex scroll-mt-4 flex-col gap-6">
      <ol className="flex items-start" aria-label={R.label}>
        {R.names.map((name, i) => {
          const done = i < step;
          const current = i === step;
          return (
            <li key={name} className="flex flex-1 flex-col items-center gap-1.5 text-center">
              <div className="flex w-full items-center">
                <span aria-hidden className={cn("h-0.5 flex-1", i === 0 ? "invisible" : i <= step ? "bg-ink" : "bg-line")} />
                <button
                  type="button"
                  disabled={!done}
                  onClick={() => goTo(i)}
                  aria-current={current ? "step" : undefined}
                  aria-label={`${name}${done ? ` — ${R.done}` : ""}`}
                  className={cn(
                    "grid size-11 shrink-0 place-items-center rounded-full font-bold transition-colors disabled:cursor-default",
                    done && "bg-ink text-surface hover:bg-ink/85",
                    current && "bg-signal text-signal-ink",
                    !done && !current && "border border-line-strong bg-surface text-ink-muted",
                  )}
                >
                  {done ? <Check aria-hidden className="size-5" /> : i + 1}
                </button>
                <span aria-hidden className={cn("h-0.5 flex-1", i === LAST_STEP ? "invisible" : i < step ? "bg-ink" : "bg-line")} />
              </div>
              <span className={cn("text-sm", current ? "font-bold" : "text-ink-muted")}>{name}</span>
            </li>
          );
        })}
      </ol>

      {step === 0 && (
        <div className={card}>
          {stepHeading}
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
                      form.setValue("lat", city.lat, {
                        shouldValidate: form.formState.isSubmitted,
                      });
                      form.setValue("lng", city.lng, {
                        shouldValidate: form.formState.isSubmitted,
                      });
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
        </div>
      )}

      {/* الترخيص إجباري: لا تُفعَّل المنشأة قبل مراجعته */}
      {step === 1 && (
        <div className={card}>
          {stepHeading}
          <p className="rounded-lg bg-primary-soft px-3 py-2 text-sm text-primary">{t.license.sectionHint}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="licenseNumber" label={t.license.number} error={e.licenseNumber?.message}>
              <Input {...fieldA11y("licenseNumber", e.licenseNumber?.message)} dir="auto" {...form.register("licenseNumber")} />
            </Field>
            <Field id="licenseExpiresOn" label={t.license.expiresOn} error={e.licenseExpiresOn?.message}>
              <Input
                {...fieldA11y("licenseExpiresOn", e.licenseExpiresOn?.message)}
                type="date"
                dir="ltr"
                {...form.register("licenseExpiresOn")}
              />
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
        </div>
      )}

      {step === 2 && (
        <div className={card}>
          {stepHeading}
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
        </div>
      )}

      <FormMessage status={status?.ok ? null : status} />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        {step > 0 ? (
          <Button type="button" variant="secondary" size="lg" onClick={() => goTo(step - 1)}>
            <ArrowLeft aria-hidden className="rtl:rotate-180" />
            {R.back}
          </Button>
        ) : (
          <span className="hidden sm:block" />
        )}
        {step < LAST_STEP ? (
          <Button type="button" size="lg" onClick={() => void next()}>
            {R.next}
            <ArrowLeft aria-hidden className="ltr:rotate-180" />
          </Button>
        ) : (
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? A.submitting : A.submit}
          </Button>
        )}
      </div>
    </form>
  );
}
