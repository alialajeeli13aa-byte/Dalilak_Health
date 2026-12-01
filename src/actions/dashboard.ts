"use server";

import { redirect } from "next/navigation";
import { isLocale, localizePath } from "@/i18n/config";
import { updateTag } from "next/cache";
import type { ActionResult } from "@/types/domain";
import { canManageFacility, requireUser, setActiveFacility } from "@/lib/auth";
import { getDashboardContext } from "@/lib/dashboard";
import {
  addDuties,
  addPhoto,
  cancelSubscriptionRequest,
  getDocument,
  submitLicense,
  submitSubscriptionRequest,
  confirmFacilityData,
  deleteDuty,
  deletePhoto,
  deleteVisit,
  linkDoctor,
  resolveReport,
  saveDoctor,
  saveVisit,
  unlinkDoctor,
  setDoctorPhoto,
  setFacilityImage,
  updateFacilityProfile,
  updateHours,
  updateServices,
} from "@/lib/data/mutations";
import { TAGS } from "@/lib/data/public";
import { resolvePrivateFile } from "@/lib/data/store";
import { findDoctorsToLink, type DoctorLinkCandidate } from "@/lib/data/queries";
import { validationFailure } from "@/lib/forms";
import {
  doctorSchema,
  dutiesSchema,
  hoursSchema,
  imageDataUrl,
  licenseSchema,
  profileSchema,
  servicesSchema,
  subscriptionRequestSchema,
  visitSchema,
  type DoctorInput,
  type DutiesInput,
  type HoursInput,
  type LicenseInput,
  type ProfileInput,
  type SubscriptionRequestInput,
  type VisitInput,
} from "@/lib/validation";

// كل action يتحقق من الجلسة والصلاحية من جديد — ما نعتمدوش على الواجهة.

function refresh(...slugs: string[]) {
  updateTag(TAGS.facilities);
  for (const slug of new Set(slugs)) updateTag(TAGS.facility(slug));
}

export async function saveProfileAction(input: ProfileInput): Promise<ActionResult> {
  const { user, facility } = await getDashboardContext();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const { phones, ...rest } = parsed.data;
  const result = updateFacilityProfile(user, facility.id, { ...rest, phones: phones.map((p) => p.value) });
  if (!result.ok) return result;
  refresh(result.data.previousSlug, result.data.slug);
  return { ok: true };
}

export async function saveHoursAction(input: HoursInput): Promise<ActionResult> {
  const { user, facility } = await getDashboardContext();
  const parsed = hoursSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const result = updateHours(user, facility.id, parsed.data);
  if (result.ok) refresh(facility.slug);
  return result;
}

export async function saveServicesAction(serviceIds: string[]): Promise<ActionResult> {
  const { user, facility } = await getDashboardContext();
  const parsed = servicesSchema.safeParse({ serviceIds });
  if (!parsed.success) return validationFailure(parsed.error);
  const result = updateServices(user, facility.id, parsed.data.serviceIds);
  if (result.ok) refresh(facility.slug);
  return result;
}

export async function saveDoctorAction(doctorId: string | null, input: DoctorInput): Promise<ActionResult<{ id: string }>> {
  const { user, facility } = await getDashboardContext();
  const parsed = doctorSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const result = saveDoctor(user, facility.id, doctorId, parsed.data);
  if (result.ok) refresh(facility.slug);
  return result;
}

export async function setDoctorPhotoAction(doctorId: string, dataUrl: string | null): Promise<ActionResult> {
  const { user, facility } = await getDashboardContext();
  if (dataUrl !== null) {
    const parsed = imageDataUrl.safeParse(dataUrl);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "imageInvalid" };
  }
  const result = setDoctorPhoto(user, facility.id, doctorId, dataUrl);
  if (result.ok) refresh(facility.slug);
  return result;
}

export async function setFacilityImageAction(field: "logo" | "coverImage", dataUrl: string | null): Promise<ActionResult> {
  const { user, facility } = await getDashboardContext();
  if (field !== "logo" && field !== "coverImage") return { ok: false, error: "unknownValue" };
  if (dataUrl !== null) {
    const parsed = imageDataUrl.safeParse(dataUrl);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "imageInvalid" };
  }
  const result = setFacilityImage(user, facility.id, field, dataUrl);
  if (result.ok) refresh(facility.slug);
  return result;
}

export async function addPhotoAction(dataUrl: string): Promise<ActionResult> {
  const { user, facility } = await getDashboardContext();
  const parsed = imageDataUrl.safeParse(dataUrl);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "imageInvalid" };
  const result = addPhoto(user, facility.id, parsed.data);
  if (result.ok) refresh(facility.slug);
  return result;
}

export async function deletePhotoAction(photoId: string): Promise<ActionResult> {
  const { user, facility } = await getDashboardContext();
  const result = deletePhoto(user, facility.id, photoId);
  if (result.ok) refresh(facility.slug);
  return result;
}

/** التبديل بين المنشآت (لمن يدير أكثر من منشأة، أو مدير المنصة) */
export async function switchFacilityAction(facilityId: string, locale: string): Promise<void> {
  const user = await requireUser();
  const target = localizePath(isLocale(locale) ? locale : "ar", "/dashboard");
  if (!canManageFacility(user, facilityId)) redirect(target);
  await setActiveFacility(facilityId);
  redirect(target);
}

/* ===== الدكاترة: ربط دكتور موجود / فك الارتباط ===== */

/** بحث في دكاترة المنصة لربطهم بمنشأتك (يرجع اللي مش مرتبطين بيك) */
export async function searchDoctorsToLinkAction(query: string): Promise<DoctorLinkCandidate[]> {
  const { facility } = await getDashboardContext();
  return findDoctorsToLink(query, facility.id);
}

export async function linkDoctorAction(doctorId: string): Promise<ActionResult> {
  const { user, facility } = await getDashboardContext();
  const result = linkDoctor(user, facility.id, doctorId);
  if (result.ok) refresh(facility.slug);
  return result;
}

export async function unlinkDoctorAction(doctorId: string): Promise<ActionResult> {
  const { user, facility } = await getDashboardContext();
  const result = unlinkDoctor(user, facility.id, doctorId);
  if (result.ok) refresh(facility.slug);
  return result;
}

/* ===== الدكاترة الزائرين ===== */

export async function saveVisitAction(visitId: string | null, input: VisitInput): Promise<ActionResult> {
  const { user, facility } = await getDashboardContext();
  const parsed = visitSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const v = parsed.data;
  const result = saveVisit(user, facility.id, visitId, {
    doctor:
      v.doctorMode === "existing"
        ? { existingId: v.existingDoctorId }
        : { fullName: v.fullName, fullNameEn: v.fullNameEn, specialtyId: v.specialtyId, title: v.title },
    startsOn: v.startsOn,
    endsOn: v.endsOn,
    visitingFrom: v.visitingFrom,
    note: v.note,
  });
  if (result.ok) refresh(facility.slug);
  return result;
}

export async function deleteVisitAction(visitId: string): Promise<ActionResult> {
  const { user, facility } = await getDashboardContext();
  const result = deleteVisit(user, facility.id, visitId);
  if (result.ok) refresh(facility.slug);
  return result;
}

/* ===== المناوبات (صيدليات) ===== */

export async function addDutiesAction(input: DutiesInput): Promise<ActionResult<{ added: number }>> {
  const { user, facility } = await getDashboardContext();
  const parsed = dutiesSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const result = addDuties(user, facility.id, parsed.data);
  if (result.ok) refresh(facility.slug);
  return result;
}

export async function deleteDutyAction(dutyId: string): Promise<ActionResult> {
  const { user, facility } = await getDashboardContext();
  const result = deleteDuty(user, dutyId);
  if (!result.ok) return result;
  refresh(facility.slug);
  return { ok: true };
}

/* ===== البلاغات و"بياناتي صحيحة" ===== */

export async function resolveReportAction(reportId: string): Promise<ActionResult> {
  const { user, facility } = await getDashboardContext();
  const result = resolveReport(user, reportId);
  if (!result.ok) return result;
  refresh(facility.slug);
  return { ok: true };
}

export async function confirmDataAction(): Promise<ActionResult> {
  const { user, facility } = await getDashboardContext();
  const result = confirmFacilityData(user, facility.id);
  if (result.ok) refresh(facility.slug);
  return result;
}

/* ===== الترخيص ===== */

export async function submitLicenseAction(input: LicenseInput): Promise<ActionResult> {
  const { user, facility } = await getDashboardContext();
  const parsed = licenseSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  return submitLicense(user, facility.id, parsed.data);
}

/** ملف الترخيص أو الإيصال يُجلب عند الطلب فقط (لا يُضمَّن في الصفحات) */
export async function getDocumentAction(kind: "license" | "receipt", id: string): Promise<ActionResult<{ file: string }>> {
  const user = await requireUser();
  if (kind !== "license" && kind !== "receipt") return { ok: false, error: "unknownValue" };
  // الصلاحية أولاً (نفس شرط RLS)، ثم الملف من التخزين الخاص
  const result = getDocument(user, kind, id);
  if (!result.ok) return result;
  const file = await resolvePrivateFile(result.data.file);
  return file ? { ok: true, data: { file } } : { ok: false, error: "network" };
}

/* ===== طلبات الاشتراك ===== */

export async function submitSubscriptionRequestAction(input: SubscriptionRequestInput): Promise<ActionResult> {
  const { user, facility } = await getDashboardContext();
  const parsed = subscriptionRequestSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  return submitSubscriptionRequest(user, facility.id, parsed.data);
}

export async function cancelSubscriptionRequestAction(requestId: string): Promise<ActionResult> {
  const user = await requireUser();
  return cancelSubscriptionRequest(user, requestId);
}
