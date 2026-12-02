"use client";

import { useEffect, useState } from "react";

export type SessionUser = { name: string; admin: boolean };

// طلب واحد مشترك لنفس الجلسة (الرأس فيه نسختان من الزر: هاتف وديسكتوب).
// مربوط بقيمة كوكي الجلسة: خروج أو دخول بحساب آخر = طلب جديد، فلا يبقى اسم الحساب السابق.
let cached: { key: string; promise: Promise<SessionUser | null> } | null = null;

/** كوكي الجلسة (Supabase: sb-…-auth-token، والوضع المحلي: dalilak_signed_in)، أو null للزائر فلا يُرسل أي طلب */
function sessionCookieKey(): string | null {
  const m = document.cookie.match(/(?:^|;\s*)((?:sb-[^=]+-auth-token(?:\.0)?|dalilak_signed_in)=[^;]*)/);
  return m ? m[1] : null;
}

function fetchSessionUser(key: string): Promise<SessionUser | null> {
  if (cached?.key !== key) {
    const promise = fetch("/api/me", { cache: "no-store", credentials: "same-origin" })
      .then((r) => (r.ok ? (r.json() as Promise<SessionUser | null>) : null))
      .catch(() => null);
    cached = { key, promise };
  }
  return cached.promise;
}

/** المستخدم الحالي في المكونات العامة المخزّنة مسبقاً؛ null للزائر أو حتى يصل الرد */
export function useSessionUser(): SessionUser | null {
  const [user, setUser] = useState<SessionUser | null>(null);
  useEffect(() => {
    const key = sessionCookieKey();
    if (!key) return;
    let alive = true;
    fetchSessionUser(key).then((u) => {
      if (alive) setUser(u);
    });
    return () => {
      alive = false;
    };
  }, []);
  return user;
}
