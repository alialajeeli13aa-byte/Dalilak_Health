import "server-only";

// حماية الدخول من تخمين كلمات المرور: بعد عدد من المحاولات الخاطئة يُقفل المفتاح (البريد أو العنوان) مؤقتاً.
// في الذاكرة (يكفي لخادم واحد)؛ عند النشر على أكثر من خادم يُنقل إلى مخزن مشترك.

type Entry = { failures: number; first: number; lockedUntil: number };

const WINDOW_MS = 15 * 60_000;
const LOCK_MS = 15 * 60_000;

const globalForLimits = globalThis as unknown as { __dalilakLoginLimits?: Map<string, Entry> };
const entries = (globalForLimits.__dalilakLoginLimits ??= new Map());

export function isLocked(key: string, now = Date.now()): boolean {
  const e = entries.get(key);
  return Boolean(e && e.lockedUntil > now);
}

/** يسجّل محاولة فاشلة؛ max: عدد المحاولات المسموح خلال 15 دقيقة */
export function recordFailure(key: string, max: number, now = Date.now()): void {
  const e = entries.get(key);
  if (!e || now - e.first > WINDOW_MS) {
    entries.set(key, { failures: 1, first: now, lockedUntil: 0 });
    return;
  }
  e.failures += 1;
  if (e.failures >= max) e.lockedUntil = now + LOCK_MS;
}

export function clearFailures(key: string): void {
  entries.delete(key);
}
