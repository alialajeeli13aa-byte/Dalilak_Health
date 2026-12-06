"use client";

import { useForm } from "react-hook-form";
import { useSearchParams } from "next/navigation";
import { useI18n } from "@/i18n/client";
import { Link } from "@/i18n/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Field, fieldA11y, FormMessage } from "@/components/dashboard/form-parts";
import { zodResolver } from "@/lib/forms";
import { useActionSubmit } from "@/lib/use-action-form";
import { loginSchema, type LoginInput } from "@/lib/validation";
import { loginAction } from "@/actions/auth";

// حقول بيضاوية بيضاء مصمتة فوق لوح الإرشاد
const pill = "h-12 rounded-full border-transparent bg-white px-5 text-board placeholder:text-board/50 dark:bg-white";

export function LoginForm() {
  const { t, locale } = useI18n();
  const next = useSearchParams().get("next") ?? undefined;
  const form = useForm<LoginInput, unknown, LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { onSubmit, pending, status } = useActionSubmit(form, (data) => loginAction(data, next, locale), "");
  const e = form.formState.errors;

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={pending} className="flex flex-col gap-4">
      <Field id="email" label={t.auth.email} error={e.email?.message}>
        <Input {...fieldA11y("email", e.email?.message)} className={pill} type="email" autoComplete="email" dir="ltr" {...form.register("email")} />
      </Field>
      <Field id="password" label={t.auth.password} error={e.password?.message}>
        <PasswordInput
          {...fieldA11y("password", e.password?.message)}
          className={`${pill} pe-14`}
          toggleClassName="end-1 text-board/60 hover:text-board"
          autoComplete="current-password"
          {...form.register("password")}
        />
      </Field>
      <Link href="/forgot-password" className="-mt-2 self-end rounded-full px-2 py-1 text-sm font-semibold text-board-ink/85 underline-offset-4 hover:text-board-ink hover:underline">
        {t.auth.forgot.link}
      </Link>
      <FormMessage status={status?.ok ? null : status} />
      <Button type="submit" size="lg" disabled={pending} className="mt-2 w-full">
        {pending ? t.auth.signingIn : t.auth.signIn}
      </Button>
    </form>
  );
}
