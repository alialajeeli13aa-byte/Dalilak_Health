import "server-only";
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type {
  City,
  Doctor,
  DoctorAffiliation,
  DoctorSchedule,
  DoctorVisit,
  Facility,
  FacilityEvent,
  FacilityLicense,
  FacilityMember,
  FacilityPhoto,
  FacilityReport,
  PharmacyDuty,
  Plan,
  PaymentSettings,
  Profile,
  Service,
  Specialty,
  Subscription,
  SubscriptionRequest,
  WorkingPeriod,
} from "@/types/domain";
import { supabaseEnabled } from "@/lib/supabase/config";
import { ACCOUNTS, buildLicenses, buildSeed, cities, emptyPaymentSettings, plans, services, specialties } from "./seed";

// مخزن البيانات في الذاكرة (قراءة سريعة للصفحات) مع مصدر دائم:
// - Supabase (إذا كانت مفاتيحه في .env.local): يُحمَّل عند تشغيل الخادم، وكل تعديل يُكتب إلى قاعدة البيانات (db.ts).
// - وإلا ملف .data/store.json (وضع محلي احتياطي، وتعمل عليه اختبارات الوحدات). أول تشغيل يُنشئ البيانات من seed.ts.

/** في وضع Supabase المستخدمون والجلسات في Supabase Auth، فهذان الحقلان فارغان */
type UserRecord = { userId: string; email: string; passwordHash: string };
type SessionRecord = { userId: string; expiresAt: number };

export type Store = {
  cities: City[];
  services: Service[];
  specialties: Specialty[];
  plans: Plan[];
  facilities: Facility[];
  hours: Map<string, WorkingPeriod[]>;
  facilityServices: { facilityId: string; serviceId: string }[];
  doctors: Doctor[];
  affiliations: DoctorAffiliation[];
  doctorSchedules: DoctorSchedule[];
  visits: DoctorVisit[];
  duties: PharmacyDuty[];
  reports: FacilityReport[];
  photos: FacilityPhoto[];
  subscriptions: Subscription[];
  members: FacilityMember[];
  profiles: Profile[];
  users: UserRecord[];
  sessions: Map<string, SessionRecord>;
  events: FacilityEvent[];
  licenses: FacilityLicense[];
  subscriptionRequests: SubscriptionRequest[];
  paymentSettings: PaymentSettings;
};

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 32);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

export const newId = (): string => randomUUID();
export const newToken = (): string => randomBytes(32).toString("base64url");

export function createStore(): Store {
  const now = new Date();
  const seed = buildSeed(now);

  return {
    cities: cities.map((c) => ({ ...c })),
    services: services.map((s) => ({ ...s })),
    specialties: specialties.map((s) => ({ ...s })),
    plans: plans.map((p) => ({ ...p, features: { ...p.features } })),
    facilities: seed.facilities,
    hours: seed.hours,
    facilityServices: seed.facilityServices,
    doctors: seed.doctors,
    affiliations: seed.affiliations,
    doctorSchedules: seed.doctorSchedules,
    visits: seed.visits,
    duties: seed.duties,
    reports: seed.reports,
    photos: [],
    subscriptions: seed.subscriptions,
    members: seed.members,
    profiles: seed.profiles,
    users: ACCOUNTS.map((a) => ({ userId: a.userId, email: a.email, passwordHash: hashPassword(a.password) })),
    sessions: new Map(),
    events: seedEvents(now),
    licenses: seed.licenses,
    subscriptionRequests: [],
    paymentSettings: emptyPaymentSettings(),
  };
}

/** أحداث أولية لآخر 30 يوماً لمستشفى النور (باقة مميزة) لتظهر الإحصائيات من البداية */
function seedEvents(now: Date): FacilityEvent[] {
  const events: FacilityEvent[] = [];
  let n = 0;
  for (let day = 0; day < 30; day++) {
    // أرقام ثابتة (دون عشوائية) لتكون النتائج متوقعة
    const views = 20 + ((day * 7) % 15);
    const calls = 3 + ((day * 3) % 6);
    const directions = 2 + ((day * 5) % 5);
    const at = new Date(now.getTime() - day * 86_400_000 - 3_600_000).toISOString();
    const push = (kind: FacilityEvent["kind"], count: number) => {
      for (let i = 0; i < count; i++) {
        events.push({ id: `evt-${++n}`, facilityId: "fac-al-noor-hospital", kind, createdAt: at });
      }
    };
    push("view", views);
    push("call", calls);
    push("directions", directions);
  }
  return events;
}

/* ===== الحفظ في ملف ===== */

/** يتغيّر مع أي تغيير في شكل المخزن: النسخة القديمة من الملف تُستبدل بدل أن تكسر التطبيق */
const STORE_VERSION = 5;
// DALILAK_DATA_DIR: مجلد بيانات بديل (لتشغيل نسخة اختبار دون لمس بيانات الخادم الأساسي)
const DATA_DIR = process.env.DALILAK_DATA_DIR || join(process.cwd(), ".data");
const DATA_FILE = join(DATA_DIR, "store.json");

type Persisted = Omit<Store, "hours" | "sessions"> & {
  version: number;
  hours: [string, WorkingPeriod[]][];
  sessions: [string, SessionRecord][];
};

function serialize(store: Store): string {
  const data: Persisted = {
    ...store,
    version: STORE_VERSION,
    hours: [...store.hours.entries()],
    sessions: [...store.sessions.entries()],
  };
  return JSON.stringify(data);
}

/**
 * ترقية ملف بيانات قديم بدل مسحه، حتى لا تضيع المنشآت والحسابات التي أُضيفت:
 * 3 → 4: التراخيص وطلبات الاشتراك وبيانات الدفع، وإزالة شارة «موثّق» من ميزات الباقات.
 * 4 → 5: دمج البلاغات المفتوحة المتشابهة (نفس المنشأة والنوع) بعدّاد وقائمة ملاحظات.
 */
function migrate(data: Persisted): Persisted | null {
  let d = data;
  if (d.version === 3) d = migrate3to4(d);
  if (d.version === 4) d = migrate4to5(d);
  return d.version === STORE_VERSION ? d : null;
}

type LegacyReport = Omit<FacilityReport, "count" | "notes" | "lastReportedAt"> & { note?: string | null };

function migrate4to5(data: Persisted): Persisted {
  const legacy = data.reports as unknown as LegacyReport[];
  const merged: FacilityReport[] = [];
  const openByKey = new Map<string, FacilityReport>();
  // الأقدم أولاً حتى يبقى أول بلاغ هو الأصل وتكون الملاحظات الأحدث في المقدمة
  for (const r of [...legacy].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    const note = r.note ?? null;
    const key = `${r.facilityId}|${r.kind}`;
    const existing = r.status === "open" ? openByKey.get(key) : undefined;
    if (existing) {
      existing.count += 1;
      existing.lastReportedAt = r.createdAt;
      if (note) existing.notes = [note, ...existing.notes.filter((n) => n !== note)].slice(0, 5);
      continue;
    }
    const { note: _drop, ...rest } = r;
    void _drop;
    const next: FacilityReport = { ...rest, count: 1, notes: note ? [note] : [], lastReportedAt: r.createdAt };
    merged.push(next);
    if (r.status === "open") openByKey.set(key, next);
  }
  return { ...data, version: 5, reports: merged };
}

function migrate3to4(data: Persisted): Persisted {
  const licenses = buildLicenses(data.facilities, new Date());
  const licensed = new Set(licenses.filter((l) => l.status === "approved").map((l) => l.facilityId));
  return {
    ...data,
    version: 4,
    facilities: data.facilities.map((f) => ({ ...f, isVerified: licensed.has(f.id) })),
    plans: data.plans.map((p) => {
      const features = { ...p.features } as typeof p.features & { verified_badge?: boolean };
      delete features.verified_badge;
      return { ...p, features };
    }),
    licenses,
    subscriptionRequests: [],
    paymentSettings: emptyPaymentSettings(),
  };
}

function loadFromDisk(): { store: Store; migrated: boolean } | null {
  try {
    if (!existsSync(DATA_FILE)) return null;
    const raw = JSON.parse(readFileSync(DATA_FILE, "utf8")) as Persisted;
    const data = migrate(raw);
    if (!data) return null;
    const { hours, sessions, ...rest } = data;
    delete (rest as Partial<Persisted>).version;
    return {
      store: { ...(rest as Omit<Store, "hours" | "sessions">), hours: new Map(hours), sessions: new Map(sessions) },
      migrated: raw.version !== STORE_VERSION,
    };
  } catch {
    // ملف تالف: نبدأ من البيانات الأولية بدلاً من توقف التطبيق
    return null;
  }
}

function writeToDisk(store: Store) {
  try {
    mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${DATA_FILE}.tmp`;
    writeFileSync(tmp, serialize(store));
    renameSync(tmp, DATA_FILE);
  } catch (e) {
    console.error("تعذّر حفظ البيانات:", e);
  }
}

const globalForStore = globalThis as unknown as {
  __dalilakStore?: Store;
  __dalilakStoreVersion?: number;
  __dalilakSaveTimer?: ReturnType<typeof setTimeout>;
};

export const USE_SUPABASE = supabaseEnabled();

export function getStore(): Store {
  if (USE_SUPABASE) {
    if (!globalForStore.__dalilakStore) throw new Error("بيانات Supabase لم تُحمَّل بعد");
    return globalForStore.__dalilakStore;
  }
  if (!globalForStore.__dalilakStore || globalForStore.__dalilakStoreVersion !== STORE_VERSION) {
    const loaded = loadFromDisk();
    globalForStore.__dalilakStore = loaded?.store ?? createStore();
    globalForStore.__dalilakStoreVersion = STORE_VERSION;
    if (!loaded || loaded.migrated) writeToDisk(globalForStore.__dalilakStore);
  }
  return globalForStore.__dalilakStore;
}

/** يحفظ المخزن بعد أي تعديل (مع تجميع التعديلات المتتالية): إلى Supabase أو إلى الملف */
export function persistStore(): void {
  dbStateChanges();
  clearTimeout(globalForStore.__dalilakSaveTimer);
  globalForStore.__dalilakSaveTimer = setTimeout(() => {
    if (USE_SUPABASE) void syncToDb();
    else if (globalForStore.__dalilakStore) writeToDisk(globalForStore.__dalilakStore);
  }, 150);
}

/* ===== Supabase ===== */

const dbState = globalThis as unknown as {
  __dalilakSnapshot?: import("./db").Snapshot;
  __dalilakSync?: Promise<void>;
  __dalilakDirty?: boolean;
  __dalilakLastWrite?: number;
  __dalilakRefreshTimer?: ReturnType<typeof setInterval>;
  __dalilakRetries?: number;
  /** عدّاد التعديلات: التحديث الدوري يُلغى إذا حدث تعديل أثناء التحميل */
  __dalilakChanges?: number;
};

function dbStateChanges() {
  dbState.__dalilakChanges = (dbState.__dalilakChanges ?? 0) + 1;
}

/** كتابة التعديلات إلى Supabase، واحدة بعد الأخرى. عند الفشل تُعاد المحاولة بعد 5 ثوانٍ (البيانات باقية في الذاكرة) */
function syncToDb(): Promise<void> {
  dbState.__dalilakDirty = true;
  const run = async () => {
    if (!dbState.__dalilakDirty) return;
    dbState.__dalilakDirty = false;
    const store = globalForStore.__dalilakStore;
    if (!store || !dbState.__dalilakSnapshot) return;
    const [{ writeChanges }, { supabaseAdmin }] = await Promise.all([import("./db"), import("@/lib/supabase/admin")]);
    let errors: string[];
    try {
      const result = await writeChanges(supabaseAdmin(), store, dbState.__dalilakSnapshot);
      dbState.__dalilakSnapshot = result.snapshot;
      dbState.__dalilakLastWrite = Date.now();
      errors = result.errors;
    } catch (e) {
      errors = [(e as Error).message];
    }
    if (errors.length) {
      // إعادة المحاولة بفواصل متزايدة (5 ثوانٍ حتى دقيقتين)، والبيانات باقية في الذاكرة
      dbState.__dalilakRetries = (dbState.__dalilakRetries ?? 0) + 1;
      const delay = Math.min(120_000, 5000 * 2 ** (dbState.__dalilakRetries - 1));
      console.error(`تعذّر حفظ بعض التعديلات في Supabase (إعادة المحاولة بعد ${delay / 1000} ث):`, errors.slice(0, 5));
      setTimeout(() => void syncToDb(), delay);
    } else {
      dbState.__dalilakRetries = 0;
    }
  };
  dbState.__dalilakSync = (dbState.__dalilakSync ?? Promise.resolve()).then(run, run);
  return dbState.__dalilakSync;
}

/** ينتظر حتى تُكتب كل التعديلات المعلّقة (للعمليات التي يجب أن تُحفظ قبل الرد، وللسكربتات) */
export async function flushStore(): Promise<void> {
  if (!USE_SUPABASE) {
    clearTimeout(globalForStore.__dalilakSaveTimer);
    if (globalForStore.__dalilakStore) writeToDisk(globalForStore.__dalilakStore);
    return;
  }
  clearTimeout(globalForStore.__dalilakSaveTimer);
  await syncToDb();
}

/** ملف خاص (ترخيص، إيصال) كـ data URL: من Storage في وضع Supabase */
export async function resolvePrivateFile(ref: string): Promise<string | null> {
  if (ref.startsWith("data:")) return ref;
  if (!USE_SUPABASE) return null;
  const [{ readPrivateFile }, { supabaseAdmin }] = await Promise.all([import("./db"), import("@/lib/supabase/admin")]);
  return readPrivateFile(supabaseAdmin(), ref);
}

async function loadFromSupabase(): Promise<void> {
  const [{ loadStoreFromDb, snapshotOf }, { supabaseAdmin }] = await Promise.all([import("./db"), import("@/lib/supabase/admin")]);
  const store = await loadStoreFromDb(supabaseAdmin());
  if (store.plans.length === 0) {
    throw new Error("قاعدة بيانات Supabase فارغة. شغّل: npm run db:import");
  }
  globalForStore.__dalilakStore = store;
  dbState.__dalilakSnapshot = snapshotOf(store);
}

/**
 * تحديث دوري من قاعدة البيانات (كل دقيقة، إذا لا توجد كتابة معلّقة): يلتقط أي تعديل تم من خارج هذا الخادم
 * (لوحة Supabase أو خادم آخر).
 */
function startRefresh() {
  if (dbState.__dalilakRefreshTimer) return;
  dbState.__dalilakRefreshTimer = setInterval(async () => {
    const quiet = !dbState.__dalilakDirty && Date.now() - (dbState.__dalilakLastWrite ?? 0) > 15_000;
    if (!quiet) return;
    try {
      await (dbState.__dalilakSync ?? Promise.resolve());
      const changesBefore = dbState.__dalilakChanges ?? 0;
      const [{ loadStoreFromDb, snapshotOf }, { supabaseAdmin }] = await Promise.all([import("./db"), import("@/lib/supabase/admin")]);
      const fresh = await loadStoreFromDb(supabaseAdmin());
      if (dbState.__dalilakDirty || (dbState.__dalilakChanges ?? 0) !== changesBefore || !globalForStore.__dalilakStore) return;
      Object.assign(globalForStore.__dalilakStore, fresh);
      dbState.__dalilakSnapshot = snapshotOf(globalForStore.__dalilakStore);
    } catch (e) {
      console.error("تعذّر تحديث البيانات من Supabase:", e);
    }
  }, 60_000);
  dbState.__dalilakRefreshTimer.unref?.();
}

// وضع Supabase: البيانات تُحمّل مرة عند أول استيراد لهذا الملف (كل الصفحات تنتظرها)
if (USE_SUPABASE && !globalForStore.__dalilakStore) {
  await loadFromSupabase();
  startRefresh();
}
