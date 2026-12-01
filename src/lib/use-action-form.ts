"use client";

import { useState, useTransition } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import type { ActionResult } from "@/types/domain";

/** تنفيذ Server Action من نموذج react-hook-form مع عرض أخطاء السيرفر على الحقول */
export function useActionSubmit<Values extends FieldValues, Output, R>(
  form: UseFormReturn<Values, unknown, Output>,
  /** يستلم القيم الخام (المدخلات)؛ السيرفر يتحقق منها من جديد بنفس المخطط */
  action: (data: Values) => Promise<ActionResult<R>>,
  successMessage: string,
  onSuccess?: (result: ActionResult<R> & { ok: true }) => void,
) {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const onSubmit = form.handleSubmit(() => {
    setStatus(null);
    const values = form.getValues();
    startTransition(async () => {
      try {
        const result = await action(values);
        // بعد redirect() من السيرفر ما فيش نتيجة، والتنقل يصير تلقائياً
        if (!result) return;
        if (result.ok) {
          setStatus({ ok: true, message: successMessage });
          onSuccess?.(result);
          return;
        }
        for (const [path, message] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(path as Path<Values>, { type: "server", message });
        }
        setStatus({ ok: false, message: result.error });
      } catch {
        setStatus({ ok: false, message: "network" });
      }
    });
  });

  return { onSubmit, pending, status, setStatus };
}
