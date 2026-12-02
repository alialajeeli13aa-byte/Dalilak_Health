"use client";

import { useEffect, useState } from "react";

export type SessionUser = { name: string; admin: boolean };

// طلب واحد مشترك لكل الصفحة (الرأس فيه نسختان من الزر: هاتف وديسكتوب)
let pending: Promise<SessionUser | null> | null = null;

/** هل في المتصفح كوكي جلسة؟ (Supabase: sb-…-auth-token، والوضع المحلي: dalilak_signed_in). الزائر العادي لا يرسل أي طلب */
function hasSessionCookie(): boolean {
  return /(?:^|;\s*)(?:sb-[^=]+-auth-token(?:\.0)?|dalilak_signed_in)=/.test(document.cookie);
}

function fetchSessionUser(): Promise<SessionUser | null> {
  pending ??= fetch("/api/me", { cache: "no-store", credentials: "same-origin" })
    .then((r) => (r.ok ? (r.json() as Promise<SessionUser | null>) : null))
    .catch(() => null);
  return pending;
}

/** المستخدم الحالي في المكونات العامة المخزّنة مسبقاً؛ null للزائر أو حتى يصل الرد */
export function useSessionUser(): SessionUser | null {
  const [user, setUser] = useState<SessionUser | null>(null);
  useEffect(() => {
    if (!hasSessionCookie()) return;
    let alive = true;
    fetchSessionUser().then((u) => {
      if (alive) setUser(u);
    });
    return () => {
      alive = false;
    };
  }, []);
  return user;
}
