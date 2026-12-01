"use client";

import { useEffect } from "react";
import { trackEvent } from "@/lib/track";

/** مشاهدة وحدة لكل منشأة في كل جلسة */
export function ViewTracker({ facilityId }: { facilityId: string }) {
  useEffect(() => {
    const key = `viewed:${facilityId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // نكمل حتى لو التخزين مقفول
    }
    trackEvent(facilityId, "view");
  }, [facilityId]);
  return null;
}
