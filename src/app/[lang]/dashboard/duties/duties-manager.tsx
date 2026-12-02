"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { fmt, plural } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMessage, Panel } from "@/components/dashboard/form-parts";
import { dutyDayLabel, dutyTimeRange } from "@/components/facility/duty-schedule";
import { formatDate } from "@/lib/arabic";
import { addDays } from "@/lib/hours";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";
import { addDutiesAction, deleteDutyAction } from "@/actions/dashboard";

const WEEKDAY_INDEX: Record<number, number> = { 6: 0, 0: 1, 1: 2, 2: 3, 3: 4, 4: 5, 5: 6 };
const DAYS_AHEAD = 28;

/** رقم اليوم في الأسبوع (0 = السبت) */
function dayIndex(date: string): number {
  return WEEKDAY_INDEX[new Date(`${date}T12:00:00Z`).getUTCDay()] ?? 0;
}

export function DutiesManager({
  duties,
  today,
}: {
  duties: { id: string; startsAt: string; endsAt: string }[];
  today: string;
}) {
  const { t, locale } = useI18n();
  const D = t.dashboard.duties;
  const router = useRouter();
  const now = useNow();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [startTime, setStartTime] = useState("20:00");
  const [endTime, setEndTime] = useState("08:00");
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const dates = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i));

  function toggle(date: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(date)) next.delete(date);
      else next.add(date);
      return next;
    });
  }

  /** اليوم نفسه من كل أسبوع (مناوبة دورية) */
  function everyWeek(date: string) {
    setSelected((prev) => new Set([...prev, ...dates.filter((d) => dayIndex(d) === dayIndex(date))]));
  }

  function save() {
    setStatus(null);
    startTransition(async () => {
      try {
        const r = await addDutiesAction({ dates: [...selected].sort(), startTime, endTime });
        if (!r.ok) {
          setStatus({ ok: false, message: r.fieldErrors?.dates ?? r.error });
          return;
        }
        const skipped = selected.size - r.data.added;
        setStatus({
          ok: true,
          message: plural(locale, r.data.added, D.added) + (skipped > 0 ? fmt(D.skipped, { n: skipped }) : ""),
        });
        setSelected(new Set());
        router.refresh();
      } catch {
        setStatus({ ok: false, message: "network" });
      }
    });
  }

  function remove(id: string) {
    // مثل حذف الأطباء والزيارات: تأكيد قبل الحذف لأنه لا يمكن التراجع
    if (!window.confirm(D.confirmDelete)) return;
    startTransition(async () => {
      try {
        const r = await deleteDutyAction(id);
        if (!r.ok) setStatus({ ok: false, message: r.error });
        router.refresh();
      } catch {
        setStatus({ ok: false, message: "network" });
      }
    });
  }

  const dutyDates = new Set(duties.map((d) => d.startsAt.slice(0, 10)));

  return (
    <div className="flex flex-col gap-6">
      <Panel title={D.addTitle} description={D.help}>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {dates.map((d) => {
            const on = selected.has(d);
            const has = dutyDates.has(d);
            return (
              <button
                key={d}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(d)}
                onContextMenu={(ev) => {
                  ev.preventDefault();
                  everyWeek(d);
                }}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center rounded-lg border text-sm transition-colors",
                  on ? "border-primary bg-primary text-primary-foreground" : "border-line bg-surface hover:bg-muted",
                )}
              >
                <span className="font-semibold">{t.days[dayIndex(d)]}</span>
                <span className={cn("text-xs tabular-nums", !on && "text-ink-muted")}>
                  {formatDate(d, { day: "numeric", month: "short" }, locale)}
                </span>
                {has && !on && <span className="mt-0.5 size-1.5 rounded-full bg-open" aria-label={D.hasDuty} />}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="duty-start">{D.start}</Label>
            <Input id="duty-start" type="time" dir="ltr" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-32" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="duty-end">{D.end}</Label>
            <Input id="duty-end" type="time" dir="ltr" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-32" />
          </div>
          {endTime <= startTime && <p className="pb-3 text-sm text-ink-muted">{D.nextMorning}</p>}
          {selected.size === 1 && (
            <Button type="button" variant="ghost" onClick={() => everyWeek([...selected][0])}>
              {D.everyWeek}
            </Button>
          )}
        </div>
        <FormMessage status={status} />
        <Button onClick={save} disabled={pending || selected.size === 0} className="self-start">
          {pending ? D.adding : selected.size > 0 ? plural(locale, selected.size, D.addN) : D.pickFirst}
        </Button>
      </Panel>

      <Panel title={D.upcoming}>
        {duties.length === 0 ? (
          <p className="text-ink-muted">{D.none}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {duties.map((d) => (
              <li key={d.id} className="flex items-center gap-3 py-2.5">
                <span className="flex-1 font-medium">{now ? dutyDayLabel(d.startsAt, now, t, locale) : ""}</span>
                <span className="text-sm text-ink-muted tabular-nums">{dutyTimeRange(d, locale)}</span>
                <Button variant="ghost" size="icon" onClick={() => remove(d.id)} disabled={pending} aria-label={D.deleteAria}>
                  <Trash2 aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
