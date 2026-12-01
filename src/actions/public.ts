"use server";

import type { ActionResult } from "@/types/domain";
import { createReport } from "@/lib/data/mutations";
import { validationFailure } from "@/lib/forms";
import { reportSchema, type ReportInput } from "@/lib/validation";

/** بلاغ "معلومة غلط" من زائر — بدون دخول وبدون أي بيانات شخصية */
export async function reportProblemAction(input: ReportInput): Promise<ActionResult> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  return createReport(parsed.data.facilityId, parsed.data.kind, parsed.data.note);
}
