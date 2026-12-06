"use server";

import { headers } from "next/headers";
import type { ActionResult } from "@/types/domain";
import { createReport } from "@/lib/data/mutations";
import { validationFailure } from "@/lib/forms";
import { allowAll } from "@/lib/rate-limit";
import { reportSchema, type ReportInput } from "@/lib/validation";

const HOUR = 60 * 60_000;

/**
 * بلاغ "معلومة غلط" من زائر — بدون دخول وبدون أي بيانات شخصية.
 * حد لكل جهاز: 3 بلاغات للمنشأة الواحدة و 10 للكل في الساعة. العنوان يبقى في ذاكرة الخادم فقط.
 */
export async function reportProblemAction(input: ReportInput): Promise<ActionResult> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const allowed = allowAll([
    { key: `report:${ip}:${parsed.data.facilityId}`, max: 3, windowMs: HOUR },
    { key: `report:${ip}`, max: 10, windowMs: HOUR },
  ]);
  if (!allowed) return { ok: false, error: "tooManyReports" };
  return createReport(parsed.data.facilityId, parsed.data.kind, parsed.data.note);
}
