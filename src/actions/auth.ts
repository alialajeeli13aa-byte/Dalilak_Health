"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ActionResult } from "@/types/domain";
import { requireUser, setActiveFacility, signInWithPassword, signOut } from "@/lib/auth";
import { changePassword, registerFacility, updateAccount } from "@/lib/data/mutations";
import { validationFailure } from "@/lib/forms";
import { clearFailures, isLocked, recordFailure } from "@/lib/rate-limit";
import { isLocale, localizePath, type Locale } from "@/i18n/config";
import {
  accountSchema,
  loginSchema,
  passwordChangeSchema,
  registerSchema,
  type AccountInput,
  type LoginInput,
  type PasswordChangeInput,
  type RegisterInput,
} from "@/lib/validation";

/** يقبل فقط مسارات داخلية، حتى لا يحدث تحويل إلى موقع خارجي */
function safeNext(next: string | undefined, fallback: string): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

function asLocale(value: string): Locale {
  return isLocale(value) ? value : "ar";
}

export async function loginAction(input: LoginInput, next: string | undefined, locale: string): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  // حماية من التخمين: 5 محاولات خاطئة للبريد أو 20 من العنوان نفسه خلال 15 دقيقة ← قفل 15 دقيقة
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const keys = [`email:${parsed.data.email}`, `ip:${ip}`];
  if (keys.some((k) => isLocked(k))) return { ok: false, error: "tooManyAttempts" };
  const user = await signInWithPassword(parsed.data.email, parsed.data.password);
  if (!user) {
    recordFailure(keys[0], 5);
    recordFailure(keys[1], 20);
    return { ok: false, error: "wrongCredentials" };
  }
  clearFailures(keys[0]);
  const l = asLocale(locale);
  redirect(safeNext(next, localizePath(l, user.isSuperAdmin ? "/admin" : "/dashboard")));
}

export async function registerAction(input: RegisterInput, locale: string): Promise<ActionResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const result = await registerFacility(parsed.data);
  if (!result.ok) return result;
  // دخول مباشر بالحساب الجديد
  if (!(await signInWithPassword(parsed.data.email, parsed.data.password))) return { ok: false, error: "network" };
  await setActiveFacility(result.data.facilityId);
  redirect(localizePath(asLocale(locale), "/dashboard?welcome=1"));
}

export async function updateAccountAction(input: AccountInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = accountSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  return updateAccount(user, parsed.data);
}

export async function changePasswordAction(input: PasswordChangeInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = passwordChangeSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  return changePassword(user, parsed.data);
}

export async function logoutAction(locale: string): Promise<void> {
  await signOut();
  redirect(localizePath(asLocale(locale), "/login"));
}
