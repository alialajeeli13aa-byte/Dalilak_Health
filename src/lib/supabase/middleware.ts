import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { NextRequest } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseEnabled } from "./config";

export type CookieToSet = { name: string; value: string; options: CookieOptions };

/**
 * تجديد جلسة Supabase Auth (رمز الدخول ينتهي كل ساعة) قبل عرض الصفحة، لأن مكونات الخادم لا تستطيع كتابة الكوكيز.
 * يحدّث كوكيز الطلب نفسه (فتقرأ الصفحة الجلسة الجديدة)، ويرجع الكوكيز التي تُرسل للمتصفح.
 * يعمل فقط إذا عند الزائر كوكي جلسة، فالزوار العاديون لا يتأخرون.
 */
export async function refreshSession(request: NextRequest): Promise<CookieToSet[]> {
  if (!supabaseEnabled() || !request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) return [];
  const toSet: CookieToSet[] = [];
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const c of list) {
          request.cookies.set(c.name, c.value);
          toSet.push(c);
        }
      },
    },
  });
  try {
    await supabase.auth.getClaims();
  } catch {
    // انقطاع الشبكة: الصفحة تُعرض، والتجديد يُعاد في الطلب التالي
  }
  return toSet;
}
