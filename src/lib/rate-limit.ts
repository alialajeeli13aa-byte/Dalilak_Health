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

/* ===== حد عام لعدد الطلبات (البلاغات مثلاً) ===== */

type Bucket = { count: number; first: number };
const globalForBuckets = globalThis as unknown as { __dalilakRateBuckets?: Map<string, Bucket> };
const buckets = (globalForBuckets.__dalilakRateBuckets ??= new Map());

/**
 * يسمح بـ `max` طلباً لكل مفتاح خلال `windowMs`، ويحسب الطلب إن سُمح به.
 * المفاتيح (مثل عنوان الجهاز) تبقى في الذاكرة فقط ولا تُكتب في قاعدة البيانات.
 */
export function allow(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  const b = buckets.get(key);
  if (!b || now - b.first > windowMs) {
    buckets.set(key, { count: 1, first: now });
    pruneBuckets(windowMs, now);
    return true;
  }
  if (b.count >= max) return false;
  b.count += 1;
  return true;
}

/** يسمح فقط إذا كانت كل المفاتيح تحت حدها، ثم يحسب الطلب على كلها */
export function allowAll(rules: { key: string; max: number; windowMs: number }[], now = Date.now()): boolean {
  const blocked = rules.some(({ key, max, windowMs }) => {
    const b = buckets.get(key);
    return Boolean(b && now - b.first <= windowMs && b.count >= max);
  });
  if (blocked) return false;
  for (const r of rules) allow(r.key, r.max, r.windowMs, now);
  return true;
}

/** تنظيف المفاتيح المنتهية من حين لآخر حتى لا تكبر الذاكرة */
function pruneBuckets(windowMs: number, now: number) {
  if (buckets.size < 5_000) return;
  for (const [k, v] of buckets) if (now - v.first > windowMs) buckets.delete(k);
}
