"use client";

import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { CheckCircle2 } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { Link } from "@/i18n/link";
import { translateMessage } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OtpInput } from "@/components/ui/otp-input";
import { PasswordInput } from "@/components/ui/password-input";
import { Field, fieldA11y } from "@/components/dashboard/form-parts";
import { zodResolver } from "@/lib/forms";
import { cn } from "@/lib/utils";
import {
  forgotEmailSchema,
  otpSchema,
  resetPasswordSchema,
  type ForgotEmailInput,
  type OtpInput as OtpValues,
  type ResetPasswordInput,
} from "@/lib/validation";

// حقول بيضاوية بيضاء مصمتة فوق لوح الإرشاد (مثل شاشة الدخول)
const pill = "h-12 rounded-full border-transparent bg-white px-5 text-board placeholder:text-board/50 dark:bg-white";
const RESEND_SECONDS = 60;
/** واجهة فقط: الرمز ثابت ولا يُرسل شيء */
const DEMO_CODE = "000000";

/**
 * «نسيت كلمة المرور»: البريد ← رمز من 6 أرقام ← كلمة مرور جديدة.
 * **واجهة فقط (بطلب صاحب المشروع):** لا خادم ولا إرسال، والرمز دائماً 000000،
 * وكلمة المرور لا تتغيّر فعلاً. لتفعيلها تُربط الخطوات بطريقة إرسال حقيقية.
 */
export function ForgotPasswordForm() {
  const { t } = useI18n();
  const F = t.auth.forgot;
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState("");
  const [seconds, setSeconds] = useState(0);

  const emailForm = useForm<ForgotEmailInput, unknown, ForgotEmailInput>({ resolver: zodResolver(forgotEmailSchema), defaultValues: { email: "" } });
  const codeForm = useForm<OtpValues, unknown, OtpValues>({ resolver: zodResolver(otpSchema), defaultValues: { code: "" } });
  const passwordForm = useForm<ResetPasswordInput, unknown, ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirm: "" },
  });

  const sendCode = emailForm.handleSubmit((v) => {
    setEmail(v.email);
    codeForm.reset({ code: "" });
    setSeconds(RESEND_SECONDS);
    setStep(1);
  });
  const verify = codeForm.handleSubmit((v) => {
    if (v.code === DEMO_CODE) setStep(2);
    else codeForm.setError("code", { message: "wrongCode" });
  });
  const save = passwordForm.handleSubmit(() => setStep(3));

  // عدّاد «أعد إرسال الرمز»
  useEffect(() => {
    if (step !== 1 || seconds <= 0) return;
    const id = setTimeout(() => setSeconds((x) => x - 1), 1000);
    return () => clearTimeout(id);
  }, [step, seconds]);

  // بعد تغيير الخطوة: التركيز على عنوانها (لقارئ الشاشة)
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    heading.current?.focus();
  }, [step]);

  const titles = [F.email.title, F.code.title, F.password.title, F.done.title];
  const [codeBefore, codeAfter] = F.code.body.split("{email}");
  const codeError = codeForm.formState.errors.code?.message;
  const pe = passwordForm.formState.errors;

  return (
    <div className="flex flex-col gap-6">
      {step < 3 && (
        <ol className="flex gap-2" aria-label={F.title}>
          {F.steps.map((name, i) => (
            <li key={name} aria-current={i === step ? "step" : undefined} className="flex flex-1 flex-col gap-1.5">
              <span aria-hidden className={cn("h-1.5 rounded-full", i < step ? "bg-board-ink" : i === step ? "bg-signal" : "bg-board-ink/20")} />
              <span className={cn("text-xs", i === step ? "font-bold" : "text-board-ink/70")}>{name}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="flex flex-col items-center gap-2 text-center">
        {step === 3 && <CheckCircle2 aria-hidden className="size-12 text-open" />}
        <h1 ref={heading} tabIndex={-1} className="text-[1.75rem] leading-tight font-bold outline-none">
          {titles[step]}
        </h1>
        <p className="text-board-ink/80">
          {step === 0 && F.email.body}
          {step === 1 && (
            <>
              {codeBefore}
              <span dir="ltr" className="font-semibold text-board-ink">
                {email}
              </span>
              {codeAfter}
            </>
          )}
          {step === 2 && F.password.body}
          {step === 3 && F.done.body}
        </p>
      </div>

      {step === 0 && (
        <form onSubmit={sendCode} noValidate className="flex flex-col gap-4">
          <Field id="email" label={t.auth.email} error={emailForm.formState.errors.email?.message}>
            <Input
              {...fieldA11y("email", emailForm.formState.errors.email?.message)}
              className={pill}
              type="email"
              autoComplete="email"
              dir="ltr"
              {...emailForm.register("email")}
            />
          </Field>
          <Button type="submit" size="lg" className="mt-2 w-full">
            {F.email.send}
          </Button>
        </form>
      )}

      {step === 1 && (
        <form onSubmit={verify} noValidate className="flex flex-col gap-4">
          <Controller
            control={codeForm.control}
            name="code"
            render={({ field }) => (
              <OtpInput
                value={field.value}
                onChange={(v) => {
                  field.onChange(v);
                  if (codeForm.formState.isSubmitted) void codeForm.trigger("code");
                }}
                label={F.code.label}
                digitLabel={(n) => fmt(F.code.digit, { n })}
                invalid={Boolean(codeError)}
                describedBy={codeError ? "code-error" : undefined}
              />
            )}
          />
          {codeError && (
            <p id="code-error" role="alert" className="text-center text-sm font-semibold text-board-ink">
              {translateMessage(t, codeError)}
            </p>
          )}
          <Button type="submit" size="lg" className="mt-2 w-full">
            {F.code.verify}
          </Button>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <button
              type="button"
              disabled={seconds > 0}
              onClick={() => setSeconds(RESEND_SECONDS)}
              className="min-h-11 rounded-full px-3 font-semibold underline-offset-4 enabled:hover:underline disabled:text-board-ink/60"
            >
              {seconds > 0 ? fmt(F.code.resendIn, { s: seconds }) : F.code.resend}
            </button>
            <button
              type="button"
              onClick={() => setStep(0)}
              className="min-h-11 rounded-full px-3 font-semibold underline-offset-4 hover:underline"
            >
              {F.code.changeEmail}
            </button>
          </div>
          <p className="text-center text-xs text-board-ink/70">{F.code.spamHint}</p>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={save} noValidate className="flex flex-col gap-4">
          <Field id="new-password" label={F.password.new} error={pe.password?.message}>
            <PasswordInput
              {...fieldA11y("new-password", pe.password?.message)}
              className={`${pill} pe-14`}
              toggleClassName="end-1 text-board/60 hover:text-board"
              autoComplete="new-password"
              {...passwordForm.register("password")}
            />
          </Field>
          <Field id="confirm-password" label={F.password.confirm} error={pe.confirm?.message}>
            <PasswordInput
              {...fieldA11y("confirm-password", pe.confirm?.message)}
              className={`${pill} pe-14`}
              toggleClassName="end-1 text-board/60 hover:text-board"
              autoComplete="new-password"
              {...passwordForm.register("confirm")}
            />
          </Field>
          <Button type="submit" size="lg" className="mt-2 w-full">
            {F.password.save}
          </Button>
        </form>
      )}

      {step === 3 && (
        <Button asChild size="lg" className="w-full">
          <Link href="/login">{F.done.toLogin}</Link>
        </Button>
      )}

      {step < 3 && (
        <Link href="/login" className="self-center rounded-full px-3 py-2 text-sm font-semibold text-board-ink/85 underline-offset-4 hover:underline">
          {F.backToLogin}
        </Link>
      )}
    </div>
  );
}
