"use client";

import type { EventKind } from "@/types/domain";

/** تسجيل حدث للإحصائيات بدون أي بيانات عن الزائر. ما يوقفش التنقل حتى لو فشل */
export function trackEvent(facilityId: string, kind: EventKind): void {
  const body = JSON.stringify({ facilityId, kind });
  try {
    if (navigator.sendBeacon?.("/api/events", new Blob([body], { type: "application/json" }))) return;
    // بدون إنترنت يفشل الطلب: نتجاهله بهدوء (لا خطأ في المتصفح)
    fetch("/api/events", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
  } catch {
    // الإحصائيات مش ضرورية
  }
}
