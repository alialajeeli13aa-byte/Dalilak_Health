// نقل البيانات إلى Supabase (مرة واحدة بعد إنشاء الجداول):
//   npm run db:import            ← من .data/store.json إن وُجد، وإلا من البيانات الأولية (seed.ts)
//   npm run db:import -- --seed  ← من البيانات الأولية دائماً
// الحسابات تُنشأ في Supabase Auth: حسابات seed.ts بكلمات مرورها الموثّقة في README،
// وأي حساب آخر بكلمة مرور مؤقتة تُطبع هنا مرة واحدة.
import { createHash, randomInt } from "node:crypto";
import { existsSync } from "node:fs";

process.loadEnvFile(".env.local");
// نحمّل المخزن المحلي (الملف) كمصدر، ثم نكتبه إلى Supabase
process.env.DALILAK_LOCAL_STORE = "1";
const fromSeed = process.argv.includes("--seed");
if (fromSeed) process.env.DALILAK_DATA_DIR = ".data-seed-tmp";

const { getStore } = await import("../src/lib/data/store.ts");
const { ACCOUNTS } = await import("../src/lib/data/seed.ts");
const { snapshotOf, writeChanges } = await import("../src/lib/data/db.ts");
const { supabaseAdmin } = await import("../src/lib/supabase/admin.ts");

const db = supabaseAdmin();
const { count, error: countError } = await db.from("plans").select("id", { count: "exact", head: true });
if (countError) throw new Error(`تعذّر الاتصال بـ Supabase: ${countError.message}`);
if (count > 0 && !process.argv.includes("--force")) {
  console.log("قاعدة البيانات فيها بيانات بالفعل. لا شيء نُقل (استخدم --force لإعادة الكتابة فوقها).");
  process.exit(0);
}

const store = getStore();
console.log(`المصدر: ${fromSeed || !existsSync(".data/store.json") ? "البيانات الأولية (seed.ts)" : ".data/store.json"}`);

/* ===== المعرّفات: القديمة مثل "fac-al-noor-hospital" تتحوّل إلى UUID ثابت (نفس القيمة كل مرة) ===== */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NAMESPACE = "dalilak-health";
function uuidFor(old) {
  if (UUID.test(old)) return old.toLowerCase();
  const h = createHash("sha1").update(`${NAMESPACE}:${old}`).digest();
  h[6] = (h[6] & 0x0f) | 0x50; // الإصدار 5
  h[8] = (h[8] & 0x3f) | 0x80;
  const x = h.subarray(0, 16).toString("hex");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}

/* ===== الحسابات في Supabase Auth ===== */
const TEMP = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
const tempPassword = () => Array.from({ length: 10 }, () => TEMP[randomInt(TEMP.length)]).join("") + "@" + randomInt(10, 99);

async function findAuthUser(email) {
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const u = data.users.find((x) => x.email === email);
    if (u || data.users.length < 200) return u ?? null;
  }
}

const userIds = new Map();
const temporary = [];
for (const u of store.users) {
  const known = ACCOUNTS.find((a) => a.email === u.email);
  const password = known?.password ?? tempPassword();
  let { data, error } = await db.auth.admin.createUser({ email: u.email, password, email_confirm: true });
  if (error?.code === "email_exists") {
    const existing = await findAuthUser(u.email);
    await db.auth.admin.updateUserById(existing.id, { password });
    data = { user: existing };
    error = null;
  }
  if (error) throw new Error(`إنشاء حساب ${u.email}: ${error.message}`);
  userIds.set(u.userId, data.user.id);
  if (!known) temporary.push({ email: u.email, password });
}

/* ===== تحويل المعرّفات في كل الجداول ===== */
const ID_FIELDS = new Set(["id", "facilityId", "doctorId", "cityId", "specialtyId", "serviceId", "planId", "ownerFacilityId"]);
const remap = (obj) => {
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v !== "string") continue;
    if (k === "userId") obj[k] = userIds.get(v) ?? v;
    else if (ID_FIELDS.has(k)) obj[k] = uuidFor(v);
  }
  return obj;
};
for (const key of Object.keys(store)) {
  if (Array.isArray(store[key])) store[key].forEach(remap);
}
store.hours = new Map([...store.hours].map(([fid, periods]) => [uuidFor(fid), periods]));
store.users = [];
store.sessions = new Map();
// أحداث الإحصائيات الأقدم من 120 يوماً لا تُستخدم
const since = Date.now() - 120 * 86_400_000;
store.events = store.events.filter((e) => Date.parse(e.createdAt) >= since);

/* ===== الكتابة (الملفات تُرفع إلى Storage تلقائياً) ===== */
const empty = snapshotOf({ ...store, ...Object.fromEntries(Object.keys(store).filter((k) => Array.isArray(store[k])).map((k) => [k, []])), hours: new Map(), paymentSettings: {} });
console.log("جارٍ الكتابة إلى Supabase...");
const result = await writeChanges(db, store, empty);
if (result.errors.length) {
  console.error("أخطاء أثناء الكتابة:", result.errors);
  process.exit(1);
}

console.log(
  `تم: ${store.facilities.length} منشأة، ${store.doctors.length} طبيباً، ${store.licenses.length} ترخيصاً، ${store.events.length} حدثاً، ${userIds.size} حساباً.`,
);
if (fromSeed) (await import("node:fs")).rmSync(".data-seed-tmp", { recursive: true, force: true });
if (temporary.length) {
  console.log("\nحسابات أُضيفت من الواجهة (كلمات مرورها القديمة لا تُنقل) — كلمات مرور مؤقتة:");
  for (const t of temporary) console.log(`  ${t.email}  →  ${t.password}`);
}
process.exit(0);
