"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { UserCog } from "lucide-react";
import type { z } from "zod";
import { useI18n } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Separator } from "@/components/ui/separator";
import { zodResolver } from "@/lib/forms";
import { useActionSubmit } from "@/lib/use-action-form";
import {
  accountSchema,
  passwordChangeSchema,
  type AccountInput,
  type PasswordChangeInput,
} from "@/lib/validation";
import { changePasswordAction, updateAccountAction } from "@/actions/auth";
import { Field, fieldA11y, FormMessage } from "./form-parts";

/** «حسابي»: الاسم والهاتف وتغيير كلمة المرور — لمديري المنشآت ومدير المنصة */
export function AccountDialog({ email, initial }: { email: string; initial: AccountInput }) {
  const { t } = useI18n();
  const A = t.account;
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={A.open} title={A.open}>
          <UserCog aria-hidden />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{A.title}</DialogTitle>
        </DialogHeader>
        <ProfileForm email={email} initial={initial} />
        <Separator />
        <PasswordForm />
      </DialogContent>
    </Dialog>
  );
}

function ProfileForm({ email, initial }: { email: string; initial: AccountInput }) {
  const { t } = useI18n();
  const A = t.account;
  const router = useRouter();
  const form = useForm<AccountInput, unknown, z.output<typeof accountSchema>>({ resolver: zodResolver(accountSchema), defaultValues: initial });
  const { onSubmit, pending, status } = useActionSubmit(form, updateAccountAction, A.profileSaved, () => router.refresh());
  const e = form.formState.errors;
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <Field id="acc-email" label={A.email} hint={A.emailHint}>
        <Input id="acc-email" value={email} readOnly dir="ltr" className="bg-muted" aria-describedby="acc-email-hint" />
      </Field>
      <Field id="acc-name" label={A.name} error={e.fullName?.message}>
        <Input {...fieldA11y("acc-name", e.fullName?.message)} autoComplete="name" {...form.register("fullName")} />
      </Field>
      <Field id="acc-phone" label={A.phone} error={e.phone?.message}>
        <Input {...fieldA11y("acc-phone", e.phone?.message)} type="tel" dir="ltr" autoComplete="tel" {...form.register("phone")} />
      </Field>
      <FormMessage status={status} />
      <Button type="submit" variant="outline" disabled={pending} className="self-start">
        {pending ? t.common.saving : A.saveProfile}
      </Button>
    </form>
  );
}

const EMPTY_PASSWORDS: PasswordChangeInput = { current: "", next: "", confirm: "" };

function PasswordForm() {
  const { t } = useI18n();
  const A = t.account;
  const form = useForm<PasswordChangeInput, unknown, z.output<typeof passwordChangeSchema>>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: EMPTY_PASSWORDS,
  });
  const { onSubmit, pending, status } = useActionSubmit(form, changePasswordAction, A.passwordChanged, () => form.reset(EMPTY_PASSWORDS));
  const e = form.formState.errors;
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <h3 className="font-semibold">{A.passwordTitle}</h3>
      <Field id="pw-current" label={A.current} error={e.current?.message}>
        <PasswordInput {...fieldA11y("pw-current", e.current?.message)} autoComplete="current-password" {...form.register("current")} />
      </Field>
      <Field id="pw-next" label={A.newPassword} hint={t.auth.passwordHint} error={e.next?.message}>
        <PasswordInput {...fieldA11y("pw-next", e.next?.message, "hint")} autoComplete="new-password" {...form.register("next")} />
      </Field>
      <Field id="pw-confirm" label={A.confirm} error={e.confirm?.message}>
        <PasswordInput {...fieldA11y("pw-confirm", e.confirm?.message)} autoComplete="new-password" {...form.register("confirm")} />
      </Field>
      <FormMessage status={status} />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? t.common.saving : A.changePassword}
      </Button>
    </form>
  );
}
