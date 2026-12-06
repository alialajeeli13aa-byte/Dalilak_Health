"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "cn";
import { useI18n } from "@/i18n/client";
import { Input } from "./input";

type PasswordInputProps = Omit<React.ComponentProps<"input">, "type" | "dir"> & {
  /** ألوان زر العين (مثلاً فوق لوح الإرشاد في شاشة الدخول) */
  toggleClassName?: string;
};

/**
 * حقل كلمة مرور مع زر إظهار/إخفاء. الحاوية والحقل `dir="ltr"`، فتبقى العين يميناً في اللغتين
 * مع الخصائص المنطقية (`end-*` و `pe-*`).
 */
export function PasswordInput({ className, toggleClassName, id, ...props }: PasswordInputProps) {
  const { t } = useI18n();
  const [visible, setVisible] = React.useState(false);
  return (
    <div className="relative" dir="ltr">
      <Input {...props} id={id} dir="ltr" type={visible ? "text" : "password"} className={cn("pe-12", className)} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? t.auth.hidePassword : t.auth.showPassword}
        aria-pressed={visible}
        aria-controls={id}
        className={cn(
          "absolute inset-y-0 end-0 my-auto grid size-11 place-items-center rounded-full text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-primary",
          toggleClassName,
        )}
      >
        {visible ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
      </button>
    </div>
  );
}
