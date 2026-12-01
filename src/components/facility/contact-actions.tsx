"use client";

import { Navigation, Phone, Share2 } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { Button } from "@/components/ui/button";
import { telHref } from "@/lib/arabic";
import { directionsUrl } from "@/lib/links";
import { trackEvent } from "@/lib/track";
import { cn } from "@/lib/utils";

type Target = { id: string; name: string; phone: string | null; lat: number; lng: number };
type Size = "default" | "sm" | "lg";

export function CallButton({
  facility,
  label,
  size = "default",
  className,
}: {
  facility: Target;
  label?: string;
  size?: Size;
  className?: string;
}) {
  const { t } = useI18n();
  if (!facility.phone) {
    return (
      <Button size={size} disabled className={className}>
        <Phone aria-hidden />
        {t.common.noPhone}
      </Button>
    );
  }
  return (
    <Button asChild size={size} className={className}>
      <a
        href={telHref(facility.phone)}
        onClick={() => trackEvent(facility.id, "call")}
        aria-label={fmt(t.common.callFacility, { name: facility.name })}
      >
        <Phone aria-hidden />
        {label ?? t.common.call}
      </a>
    </Button>
  );
}

export function DirectionsButton({
  facility,
  size = "default",
  className,
}: {
  facility: Target;
  size?: Size;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <Button asChild size={size} variant="secondary" className={className}>
      <a
        href={directionsUrl(facility.lat, facility.lng)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent(facility.id, "directions")}
        aria-label={fmt(t.common.directionsTo, { name: facility.name })}
      >
        <Navigation aria-hidden className="rtl:-scale-x-100" />
        {t.common.directions}
      </a>
    </Button>
  );
}

export function ShareButton({ title, size = "default", className }: { title: string; size?: Size; className?: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ألغى المستخدم المشاركة
    }
  }

  return (
    <Button size={size} variant="outline" onClick={share} className={cn(className)}>
      <Share2 aria-hidden />
      <span aria-live="polite">{copied ? t.common.linkCopied : t.common.share}</span>
    </Button>
  );
}
