"use client";

import { useEffect } from "react";

/**
 * في وضع التطوير: يلغي أي service worker قديم (مسجّل من npm start) ويمسح الكاش،
 * لأنه يخدم ملفات JavaScript قديمة ويعطّل الصفحة.
 */
export function DevServiceWorkerReset() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    void (async () => {
      const regs = await navigator.serviceWorker.getRegistrations();
      if (regs.length === 0) return;
      await Promise.all(regs.map((r) => r.unregister()));
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      // إعادة تحميل وحدة بس بعد التنظيف — العلامة تمنع أي حلقة إعادة تحميل
      try {
        if (sessionStorage.getItem("sw-reset")) return;
        sessionStorage.setItem("sw-reset", "1");
      } catch {
        return;
      }
      window.location.reload();
    })();
  }, []);
  return null;
}
