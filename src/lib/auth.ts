import "server-only";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { lang } from "next/root-params";
import { DEFAULT_LOCALE, isLocale, localizePath, type Locale } from "@/i18n/config";
import type { Facility, MemberRole, Profile } from "@/types/domain";
import { getStore, hashPassword, newId, newToken, persistStore, USE_SUPABASE, verifyPassword } from "@/lib/data/store";

// المصادقة: Supabase Auth (البريد وكلمة المرور، والجلسة في كوكيز sb-*) إذا كان Supabase مربوطاً،
// وإلا جلسات محلية محفوظة مع البيانات (الوضع الاحتياطي). نفس الدوال في الحالتين:
// getCurrentUser / requireUser / requireSuperAdmin / getActiveFacility.

const SESSION_COOKIE = "dalilak_session";
export const FACILITY_COOKIE = "dalilak_facility";
const SIGNED_IN_HINT = "dalilak_signed_in";
const SESSION_DAYS = 30;

/**
 * هل الطلب الحالي عبر https؟ نحدد خاصية secure للكوكي من بروتوكول الطلب الفعلي لا من وضع التشغيل:
 * المتصفح يرفض كوكي secure على http (مثلاً عند فتح الموقع من الهاتف بعنوان الشبكة 192.168...)،
 * فتضيع الجلسة مع أول إجراء ويظهر المستخدم كأنه خرج.
 */
async function isSecureRequest(): Promise<boolean> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwarded) return forwarded === "https";
  const origin = h.get("origin") ?? h.get("referer");
  return origin ? origin.startsWith("https:") : false;
}

export async function createSession(userId: string): Promise<void> {
  const token = newToken();
  const expiresAt = Date.now() + SESSION_DAYS * 86_400_000;
  const sessions = getStore().sessions;
  // تنظيف الجلسات المنتهية حتى لا يكبر ملف البيانات بلا حد
  for (const [key, s] of sessions) if (s.expiresAt < Date.now()) sessions.delete(key);
  sessions.set(token, { userId, expiresAt });
  persistStore();
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: await isSecureRequest(),
    path: "/",
    expires: new Date(expiresAt),
  });
  // إشارة للمتصفح فقط (دون أي معلومة): الصفحات العامة تعرف أن هناك جلسة فتسأل /api/me عن الاسم
  (await cookies()).set(SIGNED_IN_HINT, "1", { sameSite: "lax", path: "/", expires: new Date(expiresAt) });
}

export async function signInWithPassword(email: string, password: string): Promise<Profile | null> {
  if (USE_SUPABASE) {
    const { supabaseServer } = await import("@/lib/supabase/server");
    const { data, error } = await (await supabaseServer()).auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error || !data.user) return null;
    return getStore().profiles.find((p) => p.userId === data.user.id) ?? null;
  }
  const store = getStore();
  const user = store.users.find((u) => u.email === email.trim().toLowerCase());
  if (!user || !verifyPassword(password, user.passwordHash)) return null;
  await createSession(user.userId);
  return store.profiles.find((p) => p.userId === user.userId) ?? null;
}

/** رمز جلسة المتصفح الحالي (لإبقائه عند إخراج الأجهزة الأخرى) */
export async function currentSessionToken(): Promise<string | null> {
  return (await cookies()).get(SESSION_COOKIE)?.value ?? null;
}

export async function signOut(): Promise<void> {
  if (USE_SUPABASE) {
    const { supabaseServer } = await import("@/lib/supabase/server");
    await (await supabaseServer()).auth.signOut();
  }
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    getStore().sessions.delete(token);
    persistStore();
  }
  jar.delete(SESSION_COOKIE);
  jar.delete(FACILITY_COOKIE);
  jar.delete(SIGNED_IN_HINT);
}

export async function getCurrentUser(): Promise<Profile | null> {
  // الجلسة تتحقق وقت الطلب فقط (فيها Date.now)، مش وقت التجهيز المسبق
  await connection();
  if (USE_SUPABASE) {
    const { supabaseServer } = await import("@/lib/supabase/server");
    const supabase = await supabaseServer();
    // getClaims يتحقق من توقيع رمز الدخول محلياً (دون طلب شبكة في كل صفحة)
    const { data } = await supabase.auth.getClaims();
    const userId = data?.claims?.sub;
    if (!userId) return null;
    if (!(await sessionStillValid(supabase, userId, data.claims.session_id as string | undefined))) return null;
    return getStore().profiles.find((p) => p.userId === userId) ?? null;
  }
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const store = getStore();
  const session = store.sessions.get(token);
  if (!session || session.expiresAt < Date.now()) return null;
  return store.profiles.find((p) => p.userId === session.userId) ?? null;
}

/**
 * رمز الدخول يبقى صالحاً حتى ساعة حتى لو أُلغيت الجلسة (تغيير كلمة المرور، كلمة مؤقتة من المدير).
 * لذلك نتأكد من Supabase أن الجلسة ما زالت قائمة، مرة كل دقيقة لكل جلسة على الأكثر،
 * وفوراً بعد تغيير كلمة مرور صاحبها.
 */
const SESSION_RECHECK_MS = 60_000;
const sessionChecks = ((globalThis as unknown as { __dalilakSessionChecks?: Map<string, { userId: string; at: number }> }).__dalilakSessionChecks ??=
  new Map());

async function sessionStillValid(supabase: import("@supabase/supabase-js").SupabaseClient, userId: string, sessionId: string | undefined): Promise<boolean> {
  if (!sessionId) return true;
  const last = sessionChecks.get(sessionId);
  if (last && Date.now() - last.at < SESSION_RECHECK_MS) return true;
  const { error } = await supabase.auth.getUser();
  if (error) {
    sessionChecks.delete(sessionId);
    // انقطاع الشبكة لا يُخرج المستخدم؛ الجلسة الملغاة فقط
    return !/session|jwt|not.?found|invalid/i.test(`${error.code ?? ""} ${error.message}`);
  }
  sessionChecks.set(sessionId, { userId, at: Date.now() });
  return true;
}

/** بعد تغيير كلمة المرور: كل جلسات المستخدم تُفحص من جديد في الطلب التالي */
function forgetSessionChecks(userId: string) {
  for (const [sid, v] of sessionChecks) if (v.userId === userId) sessionChecks.delete(sid);
}

/** لغة الطلب الحالي: من الرابط في مكونات الخادم، والعربية داخل الـ Server Actions */
async function requestLocale(): Promise<Locale> {
  try {
    const value = await lang();
    return isLocale(value) ? value : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

export async function requireUser(next = "/dashboard"): Promise<Profile> {
  const user = await getCurrentUser();
  if (!user) {
    const locale = await requestLocale();
    redirect(localizePath(locale, `/login?next=${encodeURIComponent(localizePath(locale, next))}`));
  }
  return user;
}

export async function requireSuperAdmin(): Promise<Profile> {
  const user = await requireUser("/admin");
  if (!user.isSuperAdmin) redirect(localizePath(await requestLocale(), "/dashboard"));
  return user;
}

export function memberRole(user: Profile, facilityId: string): MemberRole | null {
  return (
    getStore().members.find((m) => m.userId === user.userId && m.facilityId === facilityId)?.role ?? null
  );
}

/** مقابل سياسة RLS: عضو في المنشأة أو مدير المنصة */
export function canManageFacility(user: Profile, facilityId: string): boolean {
  return user.isSuperAdmin || memberRole(user, facilityId) !== null;
}

export function managedFacilities(user: Profile): Facility[] {
  const store = getStore();
  const ids = new Set(store.members.filter((m) => m.userId === user.userId).map((m) => m.facilityId));
  return store.facilities.filter((f) => ids.has(f.id));
}

/**
 * المنشأة اللي يديرها المستخدم الآن: من الكوكي إذا عنده صلاحية عليها، وإلا أول منشأة له.
 * مدير المنصة يقدر يختار أي منشأة من لوحة الإدارة.
 */
export async function getActiveFacility(user: Profile): Promise<Facility | null> {
  const store = getStore();
  const chosen = (await cookies()).get(FACILITY_COOKIE)?.value;
  if (chosen && canManageFacility(user, chosen)) {
    const f = store.facilities.find((x) => x.id === chosen);
    if (f) return f;
  }
  return managedFacilities(user)[0] ?? null;
}

export async function setActiveFacility(facilityId: string): Promise<void> {
  (await cookies()).set(FACILITY_COOKIE, facilityId, {
    httpOnly: true,
    sameSite: "lax",
    secure: await isSecureRequest(),
    path: "/",
  });
}

/* ===== الحسابات (Supabase Auth أو المحلي) ===== */

/** إنشاء حساب بالبريد وكلمة المرور. البريد يُعتبر مؤكَّداً (لا يوجد إرسال بريد بعد) */
export async function createAccount(email: string, password: string): Promise<{ ok: true; userId: string } | { ok: false; error: "emailTaken" | "network" }> {
  const normalized = email.trim().toLowerCase();
  if (getStore().profiles.some((p) => p.email === normalized)) return { ok: false, error: "emailTaken" };
  if (USE_SUPABASE) {
    const { supabaseAdmin } = await import("@/lib/supabase/admin");
    const { data, error } = await supabaseAdmin().auth.admin.createUser({ email: normalized, password, email_confirm: true });
    if (error || !data.user) return { ok: false, error: error?.code === "email_exists" ? "emailTaken" : "network" };
    return { ok: true, userId: data.user.id };
  }
  const userId = newId();
  getStore().users.push({ userId, email: normalized, passwordHash: hashPassword(password) });
  return { ok: true, userId };
}

/** هل كلمة المرور صحيحة لهذا الحساب؟ (دون فتح جلسة جديدة في المتصفح) */
export async function verifyAccountPassword(user: Profile, password: string): Promise<boolean> {
  if (USE_SUPABASE) {
    const { supabaseStateless } = await import("@/lib/supabase/server");
    const client = supabaseStateless();
    const { data, error } = await client.auth.signInWithPassword({ email: user.email, password });
    if (!error && data.session) await client.auth.signOut({ scope: "local" });
    return !error && Boolean(data.user);
  }
  const u = getStore().users.find((x) => x.userId === user.userId);
  return Boolean(u && verifyPassword(password, u.passwordHash));
}

/** المستخدم يغيّر كلمة مروره: تبقى جلسة هذا المتصفح، وتخرج الأجهزة الأخرى */
export async function changeOwnPassword(user: Profile, password: string, keepToken?: string | null): Promise<boolean> {
  if (USE_SUPABASE) {
    const { supabaseServer } = await import("@/lib/supabase/server");
    const supabase = await supabaseServer();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return false;
    await supabase.auth.signOut({ scope: "others" });
    forgetSessionChecks(user.userId);
    return true;
  }
  const store = getStore();
  const u = store.users.find((x) => x.userId === user.userId);
  if (!u) return false;
  const keep = keepToken !== undefined ? keepToken : await currentSessionToken();
  u.passwordHash = hashPassword(password);
  for (const [token, session] of store.sessions) if (session.userId === u.userId && token !== keep) store.sessions.delete(token);
  persistStore();
  return true;
}

/**
 * مدير المنصة يضع كلمة مرور مؤقتة لحساب، وتُلغى كل جلسات الحساب.
 */
export async function setAccountPassword(userId: string, password: string): Promise<boolean> {
  if (USE_SUPABASE) {
    const { supabaseAdmin } = await import("@/lib/supabase/admin");
    const admin = supabaseAdmin();
    const { error } = await admin.auth.admin.updateUserById(userId, { password });
    if (error) return false;
    // إنهاء كل جلساته المفتوحة (supabase/migrations/*_revoke_sessions.sql)
    await admin.rpc("revoke_user_sessions", { uid: userId });
    forgetSessionChecks(userId);
    return true;
  }
  const store = getStore();
  const u = store.users.find((x) => x.userId === userId);
  if (!u) return false;
  u.passwordHash = hashPassword(password);
  for (const [token, session] of store.sessions) if (session.userId === userId) store.sessions.delete(token);
  persistStore();
  return true;
}
