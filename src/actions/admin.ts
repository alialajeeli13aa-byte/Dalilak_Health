"use server";

import { redirect } from "next/navigation";
import { isLocale, localizePath } from "@/i18n/config";
import { updateTag } from "next/cache";
import type { ActionResult, FacilityStatus } from "@/types/domain";
import { requireSuperAdmin, setActiveFacility } from "@/lib/auth";
import {
  cancelSubscription,
  createSubscription,
  resolveReport,
  resetOwnerPassword,
  reviewLicense,
  reviewSubscriptionRequest,
  updatePaymentSettings,
  deleteCatalogItem,
  deleteCity,
  saveCatalogItem,
  saveCity,
  setFacilityFlags,
  setFacilityStatus,
  updatePlan,
} from "@/lib/data/mutations";
import { TAGS } from "@/lib/data/public";
import { getStore } from "@/lib/data/store";
import { validationFailure } from "@/lib/forms";
import {
  catalogItemSchema,
  citySchema,
  paymentSettingsSchema,
  planSchema,
  reviewSchema,
  subscriptionSchema,
  type CatalogItemInput,
  type CityInput,
  type PaymentSettingsInput,
  type PlanInput,
  type ReviewInput,
  type SubscriptionInput,
} from "@/lib/validation";

// كل الإجراءات هنا لمدير المنصة فقط (مقابل سياسات RLS الخاصة بـ super_admin).

function refreshFacility(facilityId: string) {
  const slug = getStore().facilities.find((f) => f.id === facilityId)?.slug;
  updateTag(TAGS.facilities);
  if (slug) updateTag(TAGS.facility(slug));
}

export async function setStatusAction(facilityId: string, status: FacilityStatus): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  if (!["pending", "active", "suspended"].includes(status)) return { ok: false, error: "unknownValue" };
  const r = setFacilityStatus(admin, facilityId, status);
  if (r.ok) refreshFacility(facilityId);
  return r;
}

export async function setFlagsAction(facilityId: string, flags: { isFeatured?: boolean }): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const r = setFacilityFlags(admin, facilityId, {
    isFeatured: typeof flags.isFeatured === "boolean" ? flags.isFeatured : undefined,
  });
  if (r.ok) refreshFacility(facilityId);
  return r;
}

/** كلمة مرور مؤقتة لمسؤول منشأة (تُعرض للمدير مرة واحدة) */
export async function resetOwnerPasswordAction(facilityId: string): Promise<ActionResult<{ email: string; password: string }>> {
  const admin = await requireSuperAdmin();
  return resetOwnerPassword(admin, facilityId);
}

/** مراجعة الترخيص. activate: تفعيل المنشأة مباشرة بعد قبول ترخيصها (للمنشآت الجديدة) */
export async function reviewLicenseAction(licenseId: string, input: ReviewInput, activate = false): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const r = reviewLicense(admin, licenseId, parsed.data);
  if (!r.ok) return r;
  if (activate && parsed.data.decision === "approved") {
    const activated = setFacilityStatus(admin, r.data.facilityId, "active");
    if (!activated.ok) return activated;
  }
  refreshFacility(r.data.facilityId);
  return { ok: true };
}

export async function reviewSubscriptionRequestAction(requestId: string, input: ReviewInput): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const r = reviewSubscriptionRequest(admin, requestId, parsed.data);
  if (!r.ok) return r;
  refreshFacility(r.data.facilityId);
  return { ok: true };
}

export async function updatePaymentSettingsAction(input: PaymentSettingsInput): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const parsed = paymentSettingsSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  return updatePaymentSettings(admin, parsed.data);
}

/** فتح لوحة منشأة معيّنة لإدارة بياناتها */
export async function manageFacilityAction(facilityId: string, locale: string): Promise<void> {
  await requireSuperAdmin();
  const l = isLocale(locale) ? locale : "ar";
  if (!getStore().facilities.some((f) => f.id === facilityId)) redirect(localizePath(l, "/admin/facilities"));
  await setActiveFacility(facilityId);
  redirect(localizePath(l, "/dashboard"));
}

export async function createSubscriptionAction(input: SubscriptionInput): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const parsed = subscriptionSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const r = createSubscription(admin, parsed.data);
  if (r.ok) refreshFacility(parsed.data.facilityId);
  return r;
}

export async function cancelSubscriptionAction(subscriptionId: string): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const facilityId = getStore().subscriptions.find((s) => s.id === subscriptionId)?.facilityId;
  const r = cancelSubscription(admin, subscriptionId);
  if (r.ok && facilityId) refreshFacility(facilityId);
  return r;
}

export async function updatePlanAction(planId: string, input: PlanInput): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const parsed = planSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const r = updatePlan(admin, planId, parsed.data);
  if (r.ok) {
    updateTag(TAGS.catalog);
    updateTag(TAGS.facilities);
  }
  return r;
}

export async function saveCatalogItemAction(
  kind: "services" | "specialties",
  id: string | null,
  input: CatalogItemInput,
): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  if (kind !== "services" && kind !== "specialties") return { ok: false, error: "unknownValue" };
  const parsed = catalogItemSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const r = saveCatalogItem(admin, kind, id, parsed.data);
  if (r.ok) {
    updateTag(TAGS.catalog);
    updateTag(TAGS.facilities);
  }
  return r;
}

export async function deleteCatalogItemAction(kind: "services" | "specialties", id: string): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  if (kind !== "services" && kind !== "specialties") return { ok: false, error: "unknownValue" };
  const r = deleteCatalogItem(admin, kind, id);
  if (r.ok) updateTag(TAGS.catalog);
  return r;
}

export async function saveCityAction(id: string | null, input: CityInput): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const parsed = citySchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const r = saveCity(admin, id, parsed.data);
  if (r.ok) {
    updateTag(TAGS.catalog);
    updateTag(TAGS.facilities);
  }
  return r;
}

export async function deleteCityAction(id: string): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const r = deleteCity(admin, id);
  if (r.ok) updateTag(TAGS.catalog);
  return r;
}

export async function resolveReportAdminAction(reportId: string): Promise<ActionResult> {
  const admin = await requireSuperAdmin();
  const r = resolveReport(admin, reportId);
  if (!r.ok) return r;
  refreshFacility(r.data.facilityId);
  return { ok: true };
}
