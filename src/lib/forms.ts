import { set, type FieldErrors, type FieldValues, type Resolver } from "react-hook-form";
import type { z } from "zod";
import type { ActionResult } from "@/types/domain";

/** ربط zod مع react-hook-form (بديل خفيف عن @hookform/resolvers) */
export function zodResolver<Input extends FieldValues, Output>(
  schema: z.ZodType<Output, Input>,
): Resolver<Input, unknown, Output> {
  return async (values) => {
    const result = await schema.safeParseAsync(values);
    if (result.success) return { values: result.data, errors: {} };

    const errors: FieldErrors<Input> = {};
    for (const issue of result.error.issues) {
      const path = issue.path.map(String).join(".") || "root";
      set(errors, path, { type: issue.code, message: issue.message });
    }
    return { values: {}, errors };
  };
}

/** تحويل أخطاء zod على السيرفر لنتيجة Server Action */
export function validationFailure(error: z.ZodError): Extract<ActionResult, { ok: false }> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.map(String).join(".");
    fieldErrors[path] ??= issue.message;
  }
  return { ok: false, error: "fixFields", fieldErrors };
}
