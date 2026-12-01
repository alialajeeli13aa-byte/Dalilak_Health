"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { ClipboardPaste, Loader2, LocateFixed } from "lucide-react";
import type { FacilityType } from "@/lib/strings";
import { MapBoundary } from "@/components/map/map-boundary";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { translateMessage } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { insideLibya, parseCoordinates, parseNumberInput, roundCoord } from "@/lib/coordinates";

const LocationPicker = dynamic(() => import("@/components/map/location-picker"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-muted" />,
});

type Props = {
  lat: number;
  lng: number;
  type: FacilityType;
  onChange: (pos: { lat: number; lng: number }) => void;
  error?: string;
};

/**
 * تحديد موقع المنشأة بأربع طرق مترابطة:
 * الضغط على الخريطة / سحب العلامة، كتابة الإحداثيات، لصق رابط خرائط Google، أو الموقع الحالي.
 */
export function LocationField({ lat, lng, type, onChange, error }: Props) {
  const { t } = useI18n();
  const L = t.locationField;
  // نص الخانات منفصل عن الرقم ليكتب المستخدم بحرية (مثلاً "32.")
  const [latText, setLatText] = useState(String(lat));
  const [lngText, setLngText] = useState(String(lng));
  const [paste, setPaste] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [locating, setLocating] = useState(false);

  // عند تغيّر الموقع من الخريطة أو من الخارج نحدّث الخانات — إلا إذا كان النص المكتوب يساوي الرقم نفسه
  // (حتى لا نمسح كتابة ناقصة مثل "32.")
  const parse = parseNumberInput;
  const [prev, setPrev] = useState({ lat, lng });
  if (prev.lat !== lat || prev.lng !== lng) {
    setPrev({ lat, lng });
    if (parse(latText) !== lat) setLatText(String(lat));
    if (parse(lngText) !== lng) setLngText(String(lng));
  }

  function applyTyped(nextLat: string, nextLng: string) {
    const a = parseNumberInput(nextLat);
    const b = parseNumberInput(nextLng);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return;
    if (!insideLibya(a, b)) {
      setMessage({ ok: false, text: L.outsideLibyaCoords });
      return;
    }
    setMessage(null);
    onChange({ lat: roundCoord(a), lng: roundCoord(b) });
  }

  function applyPaste(text: string) {
    const parsed = parseCoordinates(text);
    if (!parsed) {
      setMessage({ ok: false, text: L.cannotRead });
      return;
    }
    if (!insideLibya(parsed.lat, parsed.lng)) {
      setMessage({ ok: false, text: L.pastedOutside });
      return;
    }
    onChange(parsed);
    setPaste("");
    setMessage({ ok: true, text: L.pastedOk });
  }

  function useCurrentLocation() {
    if (!window.isSecureContext || !("geolocation" in navigator)) {
      setMessage({ ok: false, text: L.insecure });
      return;
    }
    setLocating(true);
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const here = { lat: roundCoord(pos.coords.latitude), lng: roundCoord(pos.coords.longitude) };
        if (!insideLibya(here.lat, here.lng)) {
          setMessage({ ok: false, text: L.gpsOutside });
          return;
        }
        onChange(here);
        setMessage({ ok: true, text: fmt(L.gpsOk, { n: Math.round(pos.coords.accuracy) }) });
      },
      (err) => {
        setLocating(false);
        setMessage({
          ok: false,
          text: err.code === err.PERMISSION_DENIED ? L.gpsDenied : L.gpsFailed,
        });
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-ink-muted">{L.intro}</p>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={useCurrentLocation} disabled={locating}>
          {locating ? <Loader2 aria-hidden className="animate-spin" /> : <LocateFixed aria-hidden />}
          {L.useMyLocation}
        </Button>
      </div>

      <div className="h-80 overflow-hidden rounded-card border border-line">
        <MapBoundary>
          <LocationPicker lat={lat} lng={lng} type={type} onChange={(p) => { setMessage(null); onChange(p); }} />
        </MapBoundary>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="loc-lat">{L.latitude}</Label>
          <Input
            id="loc-lat"
            inputMode="decimal"
            dir="ltr"
            value={latText}
            onChange={(e) => {
              setLatText(e.target.value);
              applyTyped(e.target.value, lngText);
            }}
            placeholder="32.8872"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="loc-lng">{L.longitude}</Label>
          <Input
            id="loc-lng"
            inputMode="decimal"
            dir="ltr"
            value={lngText}
            onChange={(e) => {
              setLngText(e.target.value);
              applyTyped(latText, e.target.value);
            }}
            placeholder="13.1913"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="loc-paste">{L.pasteLabel}</Label>
        <div className="flex gap-2">
          <Input
            id="loc-paste"
            dir="ltr"
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            onPaste={(e) => {
              const text = e.clipboardData.getData("text");
              if (text) {
                e.preventDefault();
                applyPaste(text);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyPaste(paste);
              }
            }}
            placeholder="https://maps.google.com/...  ·  32.8872, 13.1913"
          />
          <Button type="button" variant="outline" onClick={() => applyPaste(paste)} disabled={!paste.trim()} aria-label={L.applyAria}>
            <ClipboardPaste aria-hidden />
            {L.apply}
          </Button>
        </div>
      </div>

      {message && (
        <p role={message.ok ? "status" : "alert"} className={message.ok ? "text-sm text-open-text" : "text-sm text-destructive"}>
          {message.text}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {translateMessage(t, error)}
        </p>
      )}
    </div>
  );
}
