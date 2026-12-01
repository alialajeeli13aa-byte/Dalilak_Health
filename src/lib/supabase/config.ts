// إعدادات Supabase من متغيرات البيئة (.env.local). إذا كانت فارغة يعمل التطبيق بالمخزن المحلي (.data/store.json).

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Supabase مربوط؟ (الرابط والمفتاح العام موجودان) */
export function supabaseEnabled(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && process.env.DALILAK_LOCAL_STORE !== "1");
}

/** حاويات التخزين (supabase/migrations/*_storage.sql) */
export const BUCKETS = { media: "facility-media", licenses: "licenses", receipts: "receipts" } as const;

/** مرجع ملف خاص في التخزين: storage:{bucket}/{path} (الملفات العامة تُحفظ برابطها الكامل) */
export const PRIVATE_FILE_PREFIX = "storage:";
