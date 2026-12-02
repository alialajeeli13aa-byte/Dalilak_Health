"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Check, Copy, Landmark } from "lucide-react";
import type { z } from "zod";
import type { PaymentSettings } from "@/types/domain";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { plural } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DocumentField } from "@/components/dashboard/document-field";
import { Field, fieldA11y, FormMessage } from "@/components/dashboard/form-parts";
import { zodResolver } from "@/lib/forms";
import { useActionSubmit } from "@/lib/use-action-form";
import { cn } from "@/lib/utils";
import { subscriptionRequestSchema, type SubscriptionRequestInput } from "@/lib/validation";
import { submitSubscriptionRequestAction } from "@/actions/dashboard";

type PlanOption = { id: string; name: string; priceLyd: number; current: boolean };
type Output = z.output<typeof subscriptionRequestSchema>;

const MONTH_OPTIONS = [1, 3, 6, 12];

/** طلب باقة: اختيار الباقة والمدة ← بيانات التحويل ← إيصال التحويل */
export function SubscriptionRequestForm({ plans, payment }: { plans: PlanOption[]; payment: PaymentSettings }) {
  const { t, locale } = useI18n();
  const R = t.requests;
  const router = useRouter();
  // الاختيار المبدئي: الباقة التي فوق الحالية (ترقية)، أو الحالية نفسها إن كانت الأعلى (تجديد).
  // كان يختار أول باقة غير الحالية، فيقترح «الأساسية» على من باقته «المميزة» — أي تخفيضاً دون قصد.
  const currentIndex = plans.findIndex((p) => p.current);
  const initialPlan = currentIndex === -1 ? plans[0] : (plans[currentIndex + 1] ?? plans[currentIndex]);
  const form = useForm<SubscriptionRequestInput, unknown, Output>({
    resolver: zodResolver(subscriptionRequestSchema),
    defaultValues: { planId: initialPlan?.id ?? "", months: 12, receipt: "", paymentRef: "", note: "" },
  });
  const { onSubmit, pending, status } = useActionSubmit(form, submitSubscriptionRequestAction, R.submitted, () => router.refresh());
  const [planId, months] = useWatch({ control: form.control, name: ["planId", "months"] });
  const plan = plans.find((p) => p.id === planId);
  const total = plan ? plan.priceLyd * Number(months || 0) : 0;
  const e = form.formState.errors;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {/* ١. الباقة والمدة */}
      <Step n={1} title={R.stepPlan}>
        <Controller
          control={form.control}
          name="planId"
          render={({ field }) => (
            <div role="radiogroup" aria-label={R.stepPlan} className="grid gap-3 sm:grid-cols-2">
              {plans.map((p) => {
                const active = field.value === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => field.onChange(p.id)}
                    className={cn(
                      "card-lift relative flex flex-col items-start gap-1 rounded-2xl border bg-surface p-4 text-start",
                      active ? "border-2 border-primary" : "border-line",
                    )}
                  >
                    {active && (
                      <span className="absolute end-3 top-3 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                        <Check aria-hidden className="size-4" strokeWidth={3} />
                      </span>
                    )}
                    <span className="text-lg font-bold">{p.name}</span>
                    <span className="text-ink-muted">{fmt(t.dashboard.subscription.perMonth, { n: p.priceLyd })}</span>
                    {p.current && <span className="text-xs font-semibold text-primary">{t.dashboard.subscription.current}</span>}
                  </button>
                );
              })}
            </div>
          )}
        />
        <div className="flex flex-wrap items-end gap-4">
          <Field id="months" label={R.months} error={e.months?.message} className="w-48">
            <Controller
              control={form.control}
              name="months"
              render={({ field }) => (
                <Select value={String(field.value)} onValueChange={(v) => field.onChange(Number(v))}>
                  <SelectTrigger id="months" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTH_OPTIONS.map((m) => (
                      <SelectItem key={m} value={String(m)}>
                        {plural(locale, m, R.monthsOption)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          <div className="flex flex-col rounded-xl bg-primary-soft px-4 py-2">
            <span className="text-xs font-semibold text-primary">{R.total}</span>
            <span className="text-2xl font-bold text-primary tabular-nums">
              {total.toLocaleString("en")} <span className="text-base">{locale === "ar" ? "د.ل" : "LYD"}</span>
            </span>
          </div>
        </div>
      </Step>

      {/* ٢. بيانات التحويل */}
      <Step n={2} title={R.stepPay}>
        <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-2 p-4">
          <p className="flex items-center gap-2 font-bold">
            <Landmark aria-hidden className="size-5 text-primary" />
            <span dir="auto">{payment.bankName}</span>
          </p>
          <dl className="grid gap-2 sm:grid-cols-2">
            <CopyRow label={R.accountHolder} value={payment.accountHolder} />
            <CopyRow label={R.accountNumber} value={payment.accountNumber} ltr />
            {payment.iban && <CopyRow label={R.iban} value={payment.iban} ltr />}
            <CopyRow label={R.total} value={`${total} ${locale === "ar" ? "د.ل" : "LYD"}`} ltr />
          </dl>
          {payment.instructions && (
            <p dir="auto" className="whitespace-pre-line text-sm text-ink-muted">
              {payment.instructions}
            </p>
          )}
          <p className="text-sm font-medium text-closing-text">{R.transferNote}</p>
        </div>
      </Step>

      {/* ٣. الإيصال */}
      <Step n={3} title={R.stepReceipt}>
        <Controller
          control={form.control}
          name="receipt"
          render={({ field }) => (
            <DocumentField id="receipt" label={R.receipt} value={field.value} onChange={field.onChange} error={e.receipt?.message} />
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="paymentRef" label={R.paymentRef} error={e.paymentRef?.message}>
            <Input {...fieldA11y("paymentRef", e.paymentRef?.message)} dir="ltr" {...form.register("paymentRef")} />
          </Field>
          <Field id="note" label={R.note} error={e.note?.message}>
            <Input {...fieldA11y("note", e.note?.message)} {...form.register("note")} />
          </Field>
        </div>
      </Step>

      <FormMessage status={status} />
      <Button type="submit" size="lg" disabled={pending} className="self-start">
        {pending ? R.submitting : R.submit}
      </Button>
    </form>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="flex items-center gap-2.5 font-bold">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm text-primary-foreground">{n}</span>
        {title}
      </h3>
      {children}
    </section>
  );
}

function CopyRow({ label, value, ltr = false }: { label: string; value: string; ltr?: boolean }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg bg-surface px-3 py-2">
      <div className="flex min-w-0 flex-col">
        <dt className="text-xs text-ink-muted">{label}</dt>
        <dd className="truncate font-semibold tabular-nums" dir={ltr ? "ltr" : "auto"}>
          {value}
        </dd>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`${t.requests.copy}: ${label}`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          } catch {
            // النسخ غير متاح (مثلاً على http من عنوان الشبكة)
          }
        }}
      >
        {copied ? <Check aria-hidden className="text-open" /> : <Copy aria-hidden />}
      </Button>
    </div>
  );
}
