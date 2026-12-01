import type { DayOfWeek, DutyWindow, WorkingPeriod } from "@/types/domain";
import type { OpenStatus } from "@/lib/strings";
import { formatTime } from "@/lib/arabic";

type Lang = "ar" | "en";

/** نصوص الحالة الحية بالعربية الفصحى والإنجليزية */
const L = {
  ar: {
    open: "مفتوح الآن",
    open24: "مفتوح 24 ساعة",
    closed: "مغلق",
    closesIn: (d: string) => `يُغلق بعد ${d}`,
    opens: (when: string, time: string) => `مغلق · يفتح ${when} ${time}`,
    today: "اليوم",
    tomorrow: "غداً",
    onDutyUntil: (time: string) => `مناوبة الآن · حتى ${time}`,
    dutyClosesIn: (d: string) => `مناوبة · تنتهي بعد ${d}`,
    dutyAt: (when: string, time: string) => `مغلق · مناوبة ${when} ${time}`,
    tonight: "الليلة",
    days: ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"],
    minute: "دقيقة",
    minutes: (n: number) => (n <= 10 ? `${n} دقائق` : `${n} دقيقة`),
    hour: "ساعة",
    twoHours: "ساعتين",
    hours: (n: number) => (n <= 10 ? `${n} ساعات` : `${n} ساعة`),
  },
  en: {
    open: "Open now",
    open24: "Open 24 hours",
    closed: "Closed",
    closesIn: (d: string) => `Closes in ${d}`,
    opens: (when: string, time: string) => `Closed · opens ${when} ${time}`,
    today: "today",
    tomorrow: "tomorrow",
    onDutyUntil: (time: string) => `On duty · until ${time}`,
    dutyClosesIn: (d: string) => `On duty · ends in ${d}`,
    dutyAt: (when: string, time: string) => `Closed · on duty ${when} ${time}`,
    tonight: "tonight",
    days: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    minute: "1 min",
    minutes: (n: number) => `${n} min`,
    hour: "1 hour",
    twoHours: "2 hours",
    hours: (n: number) => `${n} hours`,
  },
} as const;

export const TIME_ZONE = "Africa/Tripoli";
const MINUTES_PER_DAY = 1440;
const MINUTES_PER_WEEK = MINUTES_PER_DAY * 7;
/** أقل من هذا قبل القفل = "يقفل قريباً" */
const CLOSING_SOON_MINUTES = 60;

const WEEKDAY_TO_INDEX: Record<string, DayOfWeek> = {
  Sat: 0,
  Sun: 1,
  Mon: 2,
  Tue: 3,
  Wed: 4,
  Thu: 5,
  Fri: 6,
};

const tripoliParts = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** اليوم (0 = السبت) والدقيقة من بداية اليوم بتوقيت طرابلس */
export function tripoliClock(now: Date): { day: DayOfWeek; minutes: number } {
  const parts = tripoliParts.formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "0";
  return {
    day: WEEKDAY_TO_INDEX[get("weekday")] ?? 0,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

const tripoliDateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** تاريخ اليوم بتوقيت طرابلس "YYYY-MM-DD" */
export function tripoliDate(now: Date): string {
  return tripoliDateFormat.format(now);
}

/** "YYYY-MM-DD" + أيام */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** وقت محلي في طرابلس → ISO. ليبيا UTC+2 طول السنة (بدون توقيت صيفي) */
export function tripoliIso(date: string, time: string): string {
  return new Date(`${date}T${time}:00+02:00`).toISOString();
}

/** "HH:MM" بتوقيت طرابلس من تاريخ ISO */
export function tripoliTimeOf(iso: string): string {
  const { minutes } = tripoliClock(new Date(iso));
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export function toMinutes(time: string): number {
  const [h = "0", m = "0"] = time.split(":");
  return Number(h) * 60 + Number(m);
}

type Interval = { start: number; end: number };

/**
 * الفترات كدقائق من بداية الأسبوع، مدموجة إذا تلاصقت أو تداخلت.
 * الفترة اللي تعدّي منتصف الليل تمتد لليوم التالي، وليلة الجمعة تمتد لما بعد نهاية الأسبوع.
 */
function weeklyIntervals(hours: WorkingPeriod[]): Interval[] {
  const sorted = hours
    .filter((p) => !p.isClosed)
    .map((p) => {
      const open = toMinutes(p.opensAt);
      let close = toMinutes(p.closesAt);
      if (close <= open) close += MINUTES_PER_DAY;
      return { start: p.day * MINUTES_PER_DAY + open, end: p.day * MINUTES_PER_DAY + close };
    })
    .sort((a, b) => a.start - b.start);

  const merged: Interval[] = [];
  for (const i of sorted) {
    const last = merged.at(-1);
    if (last && i.start <= last.end) last.end = Math.max(last.end, i.end);
    else merged.push({ ...i });
  }

  // فترة آخر الأسبوع اللي توصل لبداية السبت تكمّل مع أول فترة
  const first = merged[0];
  const last = merged.at(-1);
  if (first && last && last !== first && last.end >= first.start + MINUTES_PER_WEEK) {
    last.end = Math.max(last.end, first.end + MINUTES_PER_WEEK);
  }
  return merged;
}

export type OpenState = {
  status: OpenStatus;
  label: string;
  /** للحالة المفتوحة: دقائق باقية للقفل (null = 24 ساعة) */
  minutesToClose: number | null;
  /** صيدلية مناوبة الآن */
  onDuty?: boolean;
};

/** حالة المناوبة: الصيدلية المناوبة مفتوحة حتى لو برّا ساعات عملها العادية */
function dutyState(duties: DutyWindow[], now: Date, lang: Lang): OpenState | null {
  const t = now.getTime();
  const current = duties.find((d) => Date.parse(d.startsAt) <= t && t < Date.parse(d.endsAt));
  if (!current) return null;
  const remaining = Math.max(1, Math.round((Date.parse(current.endsAt) - t) / 60_000));
  if (remaining <= CLOSING_SOON_MINUTES) {
    return { status: "closing", label: L[lang].dutyClosesIn(formatDuration(remaining, lang)), minutesToClose: remaining, onDuty: true };
  }
  return {
    status: "open",
    label: L[lang].onDutyUntil(formatTime(tripoliTimeOf(current.endsAt), lang)),
    minutesToClose: remaining,
    onDuty: true,
  };
}

/** أقرب مناوبة جاية خلال 24 ساعة (للنص تحت "مقفول") */
function upcomingDutyLabel(duties: DutyWindow[], now: Date, lang: Lang): string | null {
  const t = now.getTime();
  const next = duties
    .filter((d) => Date.parse(d.startsAt) > t && Date.parse(d.startsAt) - t < 86_400_000)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  if (!next) return null;
  const sameDay = tripoliDate(new Date(next.startsAt)) === tripoliDate(now);
  return L[lang].dutyAt(sameDay ? L[lang].tonight : L[lang].tomorrow, formatTime(tripoliTimeOf(next.startsAt), lang));
}

function formatDuration(minutes: number, lang: Lang): string {
  const t = L[lang];
  if (minutes < 60) return minutes <= 1 ? t.minute : t.minutes(minutes);
  const hours = Math.round(minutes / 60);
  if (hours === 1) return t.hour;
  if (hours === 2) return t.twoHours;
  return t.hours(hours);
}

export function getOpenState(
  hours: WorkingPeriod[],
  is24_7: boolean,
  now: Date,
  duties: DutyWindow[] = [],
  lang: Lang = "ar",
): OpenState {
  if (is24_7) return { status: "open", label: L[lang].open24, minutesToClose: null };
  const duty = dutyState(duties, now, lang);
  if (duty) return duty;
  const regular = regularOpenState(hours, now, lang);
  if (regular.status === "closed") {
    const dutyLabel = upcomingDutyLabel(duties, now, lang);
    if (dutyLabel) return { ...regular, label: dutyLabel };
  }
  return regular;
}

function regularOpenState(hours: WorkingPeriod[], now: Date, lang: Lang): OpenState {
  const intervals = weeklyIntervals(hours);
  if (intervals.length === 0) return { status: "closed", label: L[lang].closed, minutesToClose: 0 };
  const [only] = intervals;
  if (intervals.length === 1 && only && only.start === 0 && only.end >= MINUTES_PER_WEEK) {
    return { status: "open", label: L[lang].open24, minutesToClose: null };
  }

  const { day, minutes } = tripoliClock(now);
  const nowW = day * MINUTES_PER_DAY + minutes;

  // نتحقق من الوقت الحالي ومن نفس الوقت بعد أسبوع (لفترات ليلة الجمعة اللي تعدّي للسبت)
  for (const candidate of [nowW, nowW + MINUTES_PER_WEEK]) {
    const current = intervals.find((i) => i.start <= candidate && candidate < i.end);
    if (!current) continue;

    const end = current.end;
    const remaining = end - candidate;
    if (remaining >= MINUTES_PER_WEEK) {
      return { status: "open", label: L[lang].open24, minutesToClose: null };
    }
    if (remaining <= CLOSING_SOON_MINUTES) {
      return {
        status: "closing",
        label: L[lang].closesIn(formatDuration(remaining, lang)),
        minutesToClose: remaining,
      };
    }
    return { status: "open", label: L[lang].open, minutesToClose: remaining };
  }

  return { status: "closed", label: nextOpeningLabel(intervals, nowW, day, lang), minutesToClose: 0 };
}

function nextOpeningLabel(intervals: Interval[], nowW: number, today: DayOfWeek, lang: Lang): string {
  let best: Interval | null = null;
  let bestWait = Infinity;
  for (const i of intervals) {
    const wait = (((i.start - nowW) % MINUTES_PER_WEEK) + MINUTES_PER_WEEK) % MINUTES_PER_WEEK;
    if (wait < bestWait) {
      bestWait = wait;
      best = i;
    }
  }
  if (!best) return L[lang].closed;

  const openDay = Math.floor(best.start / MINUTES_PER_DAY) as DayOfWeek;
  const m = best.start % MINUTES_PER_DAY;
  const time = formatTime(`${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`, lang);

  const t = L[lang];
  let when: string;
  if (openDay === today && bestWait < MINUTES_PER_DAY) when = t.today;
  else if (openDay === (today + 1) % 7) when = t.tomorrow;
  else when = t.days[openDay];
  return t.opens(when, time);
}

export function isOpenNow(hours: WorkingPeriod[], is24_7: boolean, now: Date, duties: DutyWindow[] = []): boolean {
  return getOpenState(hours, is24_7, now, duties).status !== "closed";
}

/** فترات كل يوم من السبت للجمعة، مرتبة حسب وقت الفتح */
export function groupByDay(hours: WorkingPeriod[]): WorkingPeriod[][] {
  const days: WorkingPeriod[][] = [[], [], [], [], [], [], []];
  for (const p of hours) days[p.day].push(p);
  for (const d of days) d.sort((a, b) => toMinutes(a.opensAt) - toMinutes(b.opensAt));
  return days;
}
