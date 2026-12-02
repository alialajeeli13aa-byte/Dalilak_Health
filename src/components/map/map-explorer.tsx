"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Building2, LayoutDashboard, LocateFixed, Loader2, Minus, Plus, Search } from "lucide-react";
import type { Map as LeafletMap } from "leaflet";
import type { City, FacilitySummary } from "@/types/domain";
import { Link } from "@/i18n/link";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { pickName, plural } from "@/i18n";
import { ACTIVE_FACILITY_TYPES, type FacilityType } from "@/lib/strings";
import { cn } from "@/lib/utils";
import { useSessionUser } from "@/lib/session-client";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/layout/illustration";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FacilityCard, FacilityCardSkeleton } from "@/components/facility/facility-card";
import { EmergencyLink } from "@/components/layout/emergency-link";
import { FacilityLoginLink } from "@/components/layout/facility-login-link";
import { LanguageSwitch } from "@/components/layout/language-switch";
import { Logo } from "@/components/layout/logo";
import { SiteMenu } from "@/components/layout/site-menu";
import { ThemeToggle } from "@/components/layout/theme";
import { BottomSheet, type SheetSnap } from "./bottom-sheet";
import { CategoryChips, CategoryGrid } from "./category-picker";
import { MapBoundary } from "./map-boundary";
import type { LatLng } from "./facility-map";

// الخريطة تُحمّل بعد المحتوى ودون SSR
const FacilityMap = dynamic(() => import("./facility-map"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-muted" aria-hidden />,
});

/** 1500 كم = كل ليبيا */
const RADIUS_OPTIONS = [5, 10, 25, 50, 150, 1500];
const CITY_STORAGE_KEY = "city";

type Origin = LatLng & { source: "city" | "gps" };

/** حدود ليبيا التقريبية */
function insideLibya({ lat, lng }: LatLng): boolean {
  return lat >= 19.5 && lat <= 33.5 && lng >= 9.3 && lng <= 25.2;
}

const noopSubscribe = () => () => {};
function readStoredCity(): string | null {
  try {
    return localStorage.getItem(CITY_STORAGE_KEY);
  } catch {
    return null;
  }
}
/**
 * معاملات الرابط تُقرأ في المتصفح فقط (لقطة الخادم فارغة) بدلاً من useSearchParams:
 * useSearchParams كان يمنع تجهيز واجهة الخريطة مسبقاً على الخادم، فتظهر بعد تحميل كل
 * الجافاسكربت (نحو 4 ثوانٍ على هاتف بطيء). الآن تصل الواجهة جاهزة، وتُطبَّق الفلاتر بعد التحميل.
 */
const readSearch = () => window.location.search;
const emptySearch = () => "";
type LoadState = "loading" | "ready" | "error";

export function MapExplorer({ cities }: { cities: City[] }) {
  const { t, locale, href } = useI18n();
  // الخريطة مخزّنة مسبقاً: صاحب الجلسة يُعرف من المتصفح، فتتحول بطاقة المنشآت إلى «أهلاً» ورابط لوحته
  const sessionUser = useSessionUser();
  const search = useSyncExternalStore(noopSubscribe, readSearch, emptySearch);
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const radiusLabel = (km: number) => (km >= 1500 ? t.map.allLibya : fmt(t.map.km, { n: km }));

  // المدينة: اختيار المستخدم، ثم الرابط، ثم آخر مدينة محفوظة، ثم أول مدينة
  const storedCity = useSyncExternalStore(noopSubscribe, readStoredCity, () => null);
  const [chosenCity, setChosenCity] = useState<string | null>(null);
  const city = cities.find((c) => c.slug === (chosenCity ?? params.get("city") ?? storedCity)) ?? cities[0];
  const citySlug = city?.slug ?? "";

  // موقع المستخدم (فقط بعد الضغط على "موقعي")
  const [gps, setGps] = useState<LatLng | null>(null);
  const origin = useMemo<Origin>(
    () =>
      gps
        ? { ...gps, source: "gps" }
        : { lat: city?.lat ?? 32.8872, lng: city?.lng ?? 13.1913, source: "city" },
    [gps, city?.lat, city?.lng],
  );

  // null = لم يغيّرها المستخدم بعد، فتؤخذ من الرابط
  const [chosenTypes, setTypes] = useState<FacilityType[] | null>(null);
  const urlType = params.get("type") as FacilityType | null;
  const types = useMemo(
    () => chosenTypes ?? (urlType && ACTIVE_FACILITY_TYPES.includes(urlType) ? [urlType] : []),
    [chosenTypes, urlType],
  );
  const [chosenOpenNow, setOpenNow] = useState<boolean | null>(null);
  const openNow = chosenOpenNow ?? params.get("open") === "1";
  const [radiusKm, setRadiusKm] = useState(25);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [snap, setSnap] = useState<SheetSnap>("peek");
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  // مرجع الخريطة لأزرار التكبير والتصغير (بديل عن السحب والضمّ بإصبعين)
  const [map, setMap] = useState<LeafletMap | null>(null);

  const requestQuery = useMemo(() => {
    const q = new URLSearchParams({
      lat: String(origin.lat),
      lng: String(origin.lng),
      radius: String(radiusKm),
      open: openNow ? "1" : "0",
    });
    if (types.length) q.set("types", types.join(","));
    return q.toString();
  }, [origin.lat, origin.lng, radiusKm, openNow, types]);
  const requestKey = `${requestQuery}#${reloadKey}`;

  // النتيجة مربوطة بمفتاح الطلب: إذا المفتاح تغيّر، الحالة "تحميل" تلقائياً
  const [result, setResult] = useState<
    { key: string; state: "ready"; facilities: FacilitySummary[] } | { key: string; state: "error" } | null
  >(null);
  const loadState: LoadState = result?.key === requestKey ? result.state : "loading";
  const facilities = result?.key === requestKey && result.state === "ready" ? result.facilities : [];
  // أثناء تحميل فلتر جديد تبقى النتائج السابقة ظاهرة (باهتة) بدل أن تختفي وتعود — أنعم للعين وللخريطة
  const previous = loadState === "loading" && result?.state === "ready" && result.facilities.length > 0 ? result.facilities : null;
  const shown = loadState === "ready" ? facilities : (previous ?? []);
  // الخريطة تُبنى بعد أول نتيجة حتى تبدأ مكبّرة عليها (تبقى بعدها ثابتة)
  const [mapReady, setMapReady] = useState(false);

  // تنزيل مكتبة الخريطة بالتوازي مع جلب النتائج، حتى لا يتأخر ظهورها
  useEffect(() => {
    void import("./facility-map");
  }, []);

  // جلب الأقرب كل ما تتغير الفلاتر أو نقطة البداية
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/facilities/nearby?${requestQuery}`, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<{ facilities: FacilitySummary[] }>;
      })
      .then((data) => {
        setResult({ key: requestKey, state: "ready", facilities: data.facilities });
        setMapReady(true);
      })
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setResult({ key: requestKey, state: "error" });
        setMapReady(true);
      });
    return () => controller.abort();
  }, [requestQuery, requestKey]);

  // نحفظ الفلاتر في الرابط ليمكن مشاركتها
  useEffect(() => {
    const q = new URLSearchParams();
    if (citySlug && origin.source === "city") q.set("city", citySlug);
    if (types.length === 1) q.set("type", types[0]);
    if (openNow) q.set("open", "1");
    const next = q.size ? `?${q}` : window.location.pathname;
    window.history.replaceState(null, "", next);
  }, [citySlug, origin.source, types, openNow]);

  const chooseCity = useCallback(
    (slug: string) => {
      if (!cities.some((c) => c.slug === slug)) return;
      setChosenCity(slug);
      setGps(null);
      setLocationError(null);
      try {
        localStorage.setItem(CITY_STORAGE_KEY, slug);
      } catch {
        // التخزين غير متاح — لا يؤثر على العمل
      }
    },
    [cities],
  );

  // يُطلب إذن الموقع فقط عند الضغط على «موقعي»
  function locate() {
    // يمنع المتصفح الموقع على http (مثلاً عند الفتح من الهاتف بعنوان الشبكة 192.168...)
    if (!window.isSecureContext) {
      setLocationError(t.location.insecure);
      return;
    }
    if (!("geolocation" in navigator)) {
      setLocationError(t.location.unavailable);
      return;
    }
    setLocating(true);
    setLocationError(null);

    const onSuccess = (pos: GeolocationPosition) => {
      setLocating(false);
      const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      if (!insideLibya(here)) {
        setLocationError(t.location.outsideLibya);
        return;
      }
      setGps(here);
      setRadiusKm((r) => Math.min(r, 25));
    };
    const onError = (err: GeolocationPositionError) => {
      setLocating(false);
      setLocationError(err.code === err.PERMISSION_DENIED ? t.location.denied : t.location.unavailable);
    };

    navigator.geolocation.getCurrentPosition(
      onSuccess,
      (err) => {
        // أجهزة دون GPS (الحاسوب مثلاً): نعيد المحاولة بدقة أقل قبل إعلان الفشل
        if (err.code === err.PERMISSION_DENIED) return onError(err);
        navigator.geolocation.getCurrentPosition(onSuccess, onError, {
          enableHighAccuracy: false,
          timeout: 15_000,
          maximumAge: 300_000,
        });
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  function toggleType(type: FacilityType | null) {
    setTypes(type === null ? [] : types.length === 1 && types[0] === type ? [] : [type]);
    setSelectedId(null);
  }

  function selectFromMap(id: string) {
    setSelectedId(id);
    setSnap((s) => (s === "peek" ? "half" : s));
    requestAnimationFrame(() => {
      listRef.current
        ?.querySelector(`[data-facility-id="${CSS.escape(id)}"]`)
        ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  function zoomBy(delta: 1 | -1) {
    if (!map) return;
    const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (delta > 0) map.zoomIn(1, { animate });
    else map.zoomOut(1, { animate });
  }

  const nextRadius = RADIUS_OPTIONS.find((km) => km > radiusKm);
  const countText =
    loadState === "loading"
      ? t.map.searching
      : loadState === "error"
        ? t.map.loadFailed
        : plural(locale, facilities.length, t.map.count);

  const zoom = origin.source === "gps" ? 14 : 12;

  const listOptions = (
    <div className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
      <span>{t.map.in}</span>
      <Select value={origin.source === "gps" ? "" : citySlug} onValueChange={chooseCity}>
        <SelectTrigger aria-label={t.map.city} size="sm" className="h-11 min-w-24 border-line md:h-9 bg-surface font-medium text-ink">
          <SelectValue placeholder={origin.source === "gps" ? t.common.myLocation : t.map.city} />
        </SelectTrigger>
        <SelectContent className="z-1100">
          {cities.map((c) => (
            <SelectItem key={c.id} value={c.slug}>
              {pickName(locale, c.name, c.nameEn)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span>{t.map.within}</span>
      <Select value={String(radiusKm)} onValueChange={(v) => setRadiusKm(Number(v))}>
        <SelectTrigger aria-label={t.map.distance} size="sm" className="h-11 border-line md:h-9 bg-surface font-medium text-ink">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="z-1100">
          {RADIUS_OPTIONS.map((km) => (
            <SelectItem key={km} value={String(km)}>
              {radiusLabel(km)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <div className="relative h-dvh overflow-hidden bg-muted">
      {/* الخريطة تملأ الشاشة، والواجهة عائمة فوقها */}
      <main className="map-explorer absolute inset-0">
        <h1 className="sr-only">{t.map.title}</h1>
        <MapBoundary>
          {mapReady ? (
            <FacilityMap
              facilities={shown}
              center={origin}
              zoom={zoom}
              userLocation={origin.source === "gps" ? origin : null}
              selectedId={selectedId}
              onSelect={selectFromMap}
              fitKey={loadState === "ready" ? requestKey : null}
              onReady={setMap}
            />
          ) : (
            <div className="size-full animate-pulse bg-muted" aria-hidden />
          )}
        </MapBoundary>
        {/* مدخل المنشآت (الشاشات الكبيرة): بطاقة عائمة في الجهة المقابلة للوحة */}
        <div className="hero-surface absolute inset-e-5 top-4 z-500 hidden w-82.5 flex-col gap-3 overflow-hidden rounded-card p-4 shadow-float md:flex">
          <div className="relative flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white/15">
              <Building2 aria-hidden className="size-5" />
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="truncate font-bold">{sessionUser ? fmt(t.map.signedInTitle, { name: sessionUser.name }) : t.map.forFacilities}</p>
              <p className="text-sm text-white/80">
                {sessionUser ? (sessionUser.admin ? t.map.signedInAdminBody : t.map.signedInBody) : t.map.forFacilitiesBody}
              </p>
            </div>
          </div>
          {sessionUser ? (
            <Link
              prefetch={false}
              href={sessionUser.admin ? "/admin" : "/dashboard"}
              className="relative inline-flex h-10 animate-in items-center justify-center gap-2 rounded-lg bg-white text-sm font-bold text-board transition-colors duration-200 fade-in-0 hover:bg-white/90"
            >
              <LayoutDashboard aria-hidden className="size-4" />
              {t.nav.dashboard}
            </Link>
          ) : (
            <div className="relative grid grid-cols-2 gap-2">
              <Link
                prefetch={false}
                href="/login"
                className="inline-flex h-10 items-center justify-center rounded-lg bg-white text-sm font-bold text-board transition-colors hover:bg-white/90"
              >
                {t.nav.facilityLogin}
              </Link>
              <Link
                prefetch={false}
                href="/register"
                className="inline-flex h-10 items-center justify-center rounded-lg border border-white/50 text-sm font-semibold text-white transition-colors hover:bg-white/15"
              >
                {t.nav.register}
              </Link>
            </div>
          )}
        </div>
        {/* أدوات الخريطة في الجهة المقابلة للوحة: التكبير والتصغير ثم «موقعي» */}
        <div className="absolute inset-e-3 bottom-[calc(var(--sheet-peek)+14px)] z-500 flex flex-col items-end gap-2 md:inset-e-5 md:bottom-6">
          {map && (
            <div
              role="group"
              aria-label={t.map.zoomControls}
              className="flex flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-float"
            >
              <button
                type="button"
                onClick={() => zoomBy(1)}
                aria-label={t.map.zoomIn}
                className="grid size-11 place-items-center text-ink transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              >
                <Plus aria-hidden className="size-5" />
              </button>
              <span aria-hidden className="h-px bg-line" />
              <button
                type="button"
                onClick={() => zoomBy(-1)}
                aria-label={t.map.zoomOut}
                className="grid size-11 place-items-center text-ink transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              >
                <Minus aria-hidden className="size-5" />
              </button>
            </div>
          )}
          <Button
            variant="outline"
            onClick={locate}
            disabled={locating}
            className="border-board bg-board text-board-ink shadow-float hover:bg-board hover:text-board-ink hover:opacity-90"
          >
            {locating ? <Loader2 aria-hidden className="animate-spin" /> : <LocateFixed aria-hidden className="text-signal" />}
            {t.common.myLocation}
          </Button>
        </div>
      </main>

      {/* اللوحة: في الشاشات الكبيرة بطاقة عائمة في بداية السطر، وفي الهاتف رأس عائم + لوحة سفلية */}
      <aside className="pointer-events-none absolute inset-x-0 top-0 z-700 flex flex-col md:inset-y-4 md:inset-s-4 md:inset-e-auto md:w-110 md:overflow-hidden md:rounded-card md:border md:border-line md:bg-background md:shadow-float md:pointer-events-auto">
        <header className="pointer-events-none flex min-w-0 flex-col gap-2.5 p-3 md:pointer-events-auto md:gap-3.5 md:border-b md:border-line md:bg-surface md:p-4">
          {/* هوية المنصة وأدواتها (الشاشات الكبيرة): لوح الإرشاد */}
          <div className="hero-surface -mx-4 -mt-4 hidden items-center gap-1 px-4 py-3.5 md:flex">
            <Link href="/" className="me-auto flex min-w-0 items-center gap-2.5 rounded-lg">
              <Logo className="size-10 shrink-0" />
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate text-lg font-bold">{t.meta.siteName}</span>
                <span className="truncate text-xs text-white/75">{t.meta.tagline}</span>
              </span>
            </Link>
            <LanguageSwitch iconOnly className="w-10 justify-center px-0 text-white hover:bg-white/15 hover:text-white" />
            <ThemeToggle className="text-white hover:bg-white/15 hover:text-white" />
            <SiteMenu className="text-white hover:bg-white/15 hover:text-white" />
          </div>

          {/* الهاتف: لوح الإرشاد الداكن يحمل البحث والأقسام. الشاشات الكبيرة: يذوب في اللوحة (md:contents) */}
          <div className="pointer-events-auto -mx-3 -mt-3 flex flex-col gap-3 bg-board px-3 pt-3 pb-2 text-board-ink md:contents">
          <div className="flex items-center gap-2">
            <SiteMenu className="text-board-ink hover:bg-board-ink/10 hover:text-board-ink md:hidden" />
            <form action={href("/search")} role="search" className="relative min-w-0 flex-1">
              <Label htmlFor="map-search" className="sr-only">
                {t.common.search}
              </Label>
              <Search aria-hidden className="pointer-events-none absolute inset-s-3 top-1/2 size-5 -translate-y-1/2 text-ink-muted" />
              <Input
                id="map-search"
                name="q"
                type="search"
                placeholder={t.common.searchPlaceholder}
                className="h-11 border-transparent bg-surface ps-10 text-base text-ink shadow-none md:h-12 md:border-line md:bg-muted/60"
                enterKeyHint="search"
              />
            </form>
            <EmergencyLink compact className="md:hidden" />
          </div>

          {/* الهاتف: لوحات الأقسام */}
          <div className="md:hidden">
            <CategoryChips value={types} onToggle={toggleType} openNow={openNow} onOpenNow={() => setOpenNow(!openNow)} />
          </div>
          </div>

          {/* مدخل المنشآت في الهاتف: تحت الأقسام داخل الرأس، فيتبع ارتفاعه (رسالة خطأ، خط أكبر) */}
          <FacilityLoginLink className="pointer-events-auto self-start border-line bg-surface text-ink shadow-float md:hidden" />

          {/* الشاشات الكبيرة: شبكة الأقسام + مفتوح الآن + الإسعاف */}
          <div className="hidden flex-col gap-3 md:flex">
            <CategoryGrid value={types} onToggle={toggleType} />
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-pressed={openNow}
                onClick={() => setOpenNow(!openNow)}
                className={cn(
                  "inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border text-sm font-semibold transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.97]",
                  openNow ? "border-2 border-ink bg-signal-soft" : "border-line bg-surface hover:border-primary",
                )}
              >
                <span aria-hidden className="size-2.5 rounded-xs bg-open" />
                {t.common.openNow}
              </button>
              <EmergencyLink compact className="h-10" />
            </div>
          </div>

          {locationError && (
            <p role="alert" className="pointer-events-auto rounded-lg border border-closing/30 bg-surface px-3 py-2 text-sm text-closing-text shadow-float md:shadow-none">
              {locationError}
            </p>
          )}
        </header>

        {/* القائمة: لوحة سفلية في الهاتف، وتكملة البطاقة العائمة في الشاشات الكبيرة */}
        <BottomSheet snap={snap} onSnapChange={setSnap} title={countText} toolbar={listOptions}>
          <div ref={listRef} className="flex flex-col gap-3 p-4 pt-1" aria-busy={loadState === "loading"}>
            {/* هياكل التحميل فقط في أول تحميل؛ بعده تبقى النتائج السابقة باهتة حتى تصل الجديدة */}
            {loadState === "loading" && !previous && Array.from({ length: 4 }, (_, i) => <FacilityCardSkeleton key={i} />)}

            {loadState === "error" && (
              <div className="flex flex-col items-start gap-3 rounded-card border border-line bg-surface shadow-card p-4">
                <p>{t.messages.network}</p>
                <Button variant="outline" onClick={() => setReloadKey((k) => k + 1)}>
                  {t.common.retry}
                </Button>
              </div>
            )}

            {loadState === "ready" && facilities.length === 0 && (
              <EmptyState
                illustration="empty-search"
                actions={
                  <>
                    {nextRadius && (
                      <Button variant="outline" onClick={() => setRadiusKm(nextRadius)}>
                        {fmt(t.map.expandTo, { label: radiusLabel(nextRadius) })}
                      </Button>
                    )}
                    {openNow && (
                      <Button variant="ghost" onClick={() => setOpenNow(false)}>
                        {t.map.showClosed}
                      </Button>
                    )}
                  </>
                }
              >
                <p className="text-ink">{openNow ? t.map.emptyOpenNow : t.map.empty}</p>
              </EmptyState>
            )}

            {shown.length > 0 && (
              // المفتاح يتغيّر مع كل نتيجة جديدة فيعاد التلاشي القصير؛ «تقليل الحركة» يلغيه (globals.css)
              <div
                key={loadState === "ready" ? requestKey : "previous"}
                className={cn(
                  "flex flex-col gap-3 transition-opacity duration-200",
                  loadState === "loading" ? "pointer-events-none opacity-55" : "animate-in fade-in-0 duration-200",
                )}
              >
                {shown.map((f) => (
                  <FacilityCard key={f.id} facility={f} selected={f.id === selectedId} onSelect={() => setSelectedId(f.id)} />
                ))}
              </div>
            )}
          </div>
        </BottomSheet>
      </aside>
    </div>
  );
}

