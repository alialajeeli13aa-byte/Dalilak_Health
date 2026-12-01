import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./config";

// عميل بصلاحية service_role: للخادم فقط، ولا يُستورد أبداً في كود المتصفح ("server-only" تمنع ذلك).
// كل الشروط (العضوية، مدير المنصة، حدود الباقة) تُفحص قبله في src/lib/data/mutations.ts.

const globalForAdmin = globalThis as unknown as { __dalilakSupabaseAdmin?: SupabaseClient };

export function supabaseAdmin(): SupabaseClient {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY غير موجود في .env.local");
  globalForAdmin.__dalilakSupabaseAdmin ??= createClient(SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return globalForAdmin.__dalilakSupabaseAdmin;
}
