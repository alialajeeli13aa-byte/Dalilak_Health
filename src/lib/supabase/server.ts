import "server-only";
import { cookies } from "next/headers";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./config";

/** عميل بجلسة المستخدم الحالي (كوكيز Supabase Auth). في مكونات الخادم الكوكيز للقراءة فقط، والتجديد يتم في proxy.ts */
export async function supabaseServer(): Promise<SupabaseClient> {
  const jar = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) jar.set(name, value, options);
        } catch {
          // مكوّن خادم (عرض الصفحة): لا يمكن كتابة الكوكيز هنا، والـ proxy يجدد الجلسة في الطلب التالي
        }
      },
    },
  });
}

/** عميل بدون جلسة ولا كوكيز: للتحقق من كلمة المرور الحالية دون المساس بجلسة المتصفح */
export function supabaseStateless(): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
