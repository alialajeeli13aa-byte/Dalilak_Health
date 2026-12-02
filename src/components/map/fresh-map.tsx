"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * يركّب الخريطة من جديد كل مرة تظهر فيها الصفحة.
 * Next 16 (cacheComponents) يُبقي الصفحة السابقة مخفية داخل <Activity> ثم يعيد إظهارها: عند الإخفاء
 * يحذف MapContainer خريطة Leaflet (map.remove)، وعند الإظهار يبقى يحمل الخريطة المحذوفة فتتعطل الطبقات
 * («Map container is being reused»، «_leaflet_pos»، «appendChild»). الحل: الخريطة تُزال مع الإخفاء
 * وتُنشأ خريطة جديدة عند الإظهار. يكفي أيضاً لتركيب React المزدوج في وضع التطوير.
 */
export function FreshMap({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    // مقصود: الإظهار والإخفاء حدثان خارجيان (Activity)، والخريطة يجب أن تتبعهما
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShown(true);
    return () => setShown(false);
  }, []);
  return shown ? children : fallback;
}
