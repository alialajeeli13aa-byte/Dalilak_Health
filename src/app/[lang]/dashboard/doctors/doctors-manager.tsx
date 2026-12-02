"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import Image from "next/image";
import { ExternalLink, Link2, Pencil, Plus, Search, Trash2, UserRound } from "lucide-react";
import type { z } from "zod";
import type { Specialty } from "@/types/domain";
import type { DoctorLinkCandidate } from "@/lib/data/queries";
import { Link } from "@/i18n/link";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { pickName, translateMessage } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Field, fieldA11y, FormMessage } from "@/components/dashboard/form-parts";
import { ImageUpload } from "@/components/dashboard/image-upload";
import { formatTimeRange } from "@/lib/arabic";
import { zodResolver } from "@/lib/forms";
import { useActionSubmit } from "@/lib/use-action-form";
import { doctorSchema, type DoctorInput } from "@/lib/validation";
import {
  linkDoctorAction,
  saveDoctorAction,
  searchDoctorsToLinkAction,
  setDoctorPhotoAction,
  unlinkDoctorAction,
} from "@/actions/dashboard";

export type DoctorRow = DoctorInput & {
  id: string;
  slug: string;
  photo: string | null;
  /** المنشأة التي أضافت الطبيب أول مرة هي التي تعدّل بياناته الأساسية */
  canEditProfile: boolean;
  otherPlaces: string[];
};
type Output = z.output<typeof doctorSchema>;

const EMPTY: DoctorInput = { fullName: "", fullNameEn: "", specialtyId: "", title: "", bio: "", isActive: true, schedules: [] };

export function DoctorsManager({ doctors, specialties, canAdd }: { doctors: DoctorRow[]; specialties: Specialty[]; canAdd: boolean }) {
  const { t, locale } = useI18n();
  const D = t.dashboard.doctors;
  const router = useRouter();
  const [editing, setEditing] = useState<DoctorRow | "new" | null>(null);
  const [deleting, setDeleting] = useState<DoctorRow | null>(null);
  const [linking, setLinking] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const specialtyName = (id: string) => specialties.find((s) => s.id === id)?.name ?? "";
  const nameOf = (d: DoctorRow) => pickName(locale, d.fullName, d.fullNameEn);
  const sep = locale === "ar" ? "، " : ", ";

  function confirmDelete() {
    if (!deleting) return;
    startTransition(async () => {
      try {
        const r = await unlinkDoctorAction(deleting.id);
        if (!r.ok) setError(r.error);
        setDeleting(null);
        router.refresh();
      } catch {
        setError("network");
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setEditing("new")} disabled={!canAdd}>
            <Plus aria-hidden />
            {D.addNew}
          </Button>
          <Button variant="outline" onClick={() => setLinking(true)} disabled={!canAdd}>
            <Link2 aria-hidden />
            {D.linkExisting}
          </Button>
        </div>
        {!canAdd && <p className="mt-2 text-sm text-ink-muted">{D.maxReached}</p>}
      </div>
      {error && <FormMessage status={{ ok: false, message: error }} />}

      {doctors.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-card border border-dashed border-line bg-surface p-6">
          <span className="grid size-11 place-items-center rounded-lg bg-primary-soft text-primary">
            <UserRound aria-hidden className="size-5" />
          </span>
          <p className="text-ink-muted">{D.empty}</p>
        </div>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {doctors.map((d) => (
            <li key={d.id} className="flex gap-3 rounded-card border border-line bg-surface shadow-card p-4">
              {d.photo ? (
                <Image src={d.photo} alt="" width={48} height={48} unoptimized className="size-12 shrink-0 rounded-full object-cover" />
              ) : (
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <UserRound aria-hidden className="size-6" />
                </span>
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="font-semibold">
                  {t.common.doctorPrefix} {nameOf(d)}
                  {!d.isActive && <span className="ms-2 rounded bg-muted px-2 text-xs text-ink-muted">{D.hidden}</span>}
                </p>
                <p className="text-sm text-ink-muted">
                  {specialtyName(d.specialtyId)}
                  {d.title ? ` · ${d.title}` : ""}
                </p>
                {/* كل يوم في سطر، والوقت لا ينكسر في منتصفه (كان سطراً واحداً تفصله فواصل) */}
                {d.schedules.length === 0 ? (
                  <p className="text-sm text-ink-muted">{D.noSchedule}</p>
                ) : (
                  <ul className="flex flex-col text-sm">
                    {d.schedules.map((s, i) => (
                      <li key={i} className="flex flex-wrap gap-x-2">
                        <span className="min-w-[4.5rem] font-semibold">{t.days[s.day]}</span>
                        <span className="whitespace-nowrap tabular-nums">{formatTimeRange(s.startsAt, s.endsAt, locale)}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {d.otherPlaces.length > 0 && <p className="text-sm text-primary">{fmt(D.alsoAt, { list: d.otherPlaces.join(sep) })}</p>}
                <Link
                  href={`/d/${d.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 self-start text-sm text-ink-muted hover:text-primary"
                >
                  <ExternalLink aria-hidden className="size-3.5" />
                  {D.publicPage}
                </Link>
              </div>
              <div className="flex shrink-0 flex-col gap-1">
                <Button variant="ghost" size="icon" onClick={() => setEditing(d)} aria-label={fmt(D.editAria, { name: nameOf(d) })}>
                  <Pencil aria-hidden />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setDeleting(d)} aria-label={fmt(D.removeAria, { name: nameOf(d) })}>
                  <Trash2 aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          {editing !== null && (
            <DoctorForm
              key={editing === "new" ? "new" : editing.id}
              doctor={editing === "new" ? null : editing}
              specialties={specialties}
              onDone={() => {
                setEditing(null);
                router.refresh();
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <LinkDoctorDialog
        open={linking}
        onOpenChange={setLinking}
        onLinked={() => {
          setLinking(false);
          router.refresh();
        }}
      />

      <Dialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{deleting && fmt(D.removeTitle, { name: nameOf(deleting) })}</DialogTitle>
            <DialogDescription>
              {deleting && deleting.otherPlaces.length > 0 ? D.removeOthers : D.removeOnly} {D.removeTip}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              {t.common.cancel}
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={pending}>
              {pending ? D.removing : D.removeConfirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DoctorForm({ doctor, specialties, onDone }: { doctor: DoctorRow | null; specialties: Specialty[]; onDone: () => void }) {
  const { t, locale } = useI18n();
  const D = t.dashboard.doctors;
  const form = useForm<DoctorInput, unknown, Output>({
    resolver: zodResolver(doctorSchema),
    defaultValues: doctor
      ? {
          fullName: doctor.fullName,
          fullNameEn: doctor.fullNameEn,
          specialtyId: doctor.specialtyId,
          title: doctor.title,
          bio: doctor.bio,
          isActive: doctor.isActive,
          schedules: doctor.schedules,
        }
      : EMPTY,
  });
  const schedules = useFieldArray({ control: form.control, name: "schedules" });
  const { onSubmit, pending, status } = useActionSubmit(form, (data) => saveDoctorAction(doctor?.id ?? null, data), t.common.saved, onDone);
  const e = form.formState.errors;
  const locked = Boolean(doctor && !doctor.canEditProfile);

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{doctor ? fmt(D.formEdit, { name: pickName(locale, doctor.fullName, doctor.fullNameEn) }) : D.formAdd}</DialogTitle>
        <DialogDescription>{D.formHint}</DialogDescription>
      </DialogHeader>
      {locked && <p className="rounded-lg bg-muted p-3 text-sm text-ink-muted">{D.locked}</p>}

      <fieldset disabled={locked} className="grid gap-4 disabled:opacity-70 sm:grid-cols-2">
        <Field id="fullName" label={D.fullName} error={e.fullName?.message}>
          <Input {...fieldA11y("fullName", e.fullName?.message)} {...form.register("fullName")} />
        </Field>
        <Field id="fullNameEn" label={D.fullNameEn} error={e.fullNameEn?.message}>
          <Input {...fieldA11y("fullNameEn", e.fullNameEn?.message)} dir="ltr" lang="en" {...form.register("fullNameEn")} />
        </Field>
        <Field id="specialtyId" label={D.specialty} error={e.specialtyId?.message}>
          <Controller
            control={form.control}
            name="specialtyId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger {...fieldA11y("specialtyId", e.specialtyId?.message)} className="w-full">
                  <SelectValue placeholder={D.chooseSpecialty} />
                </SelectTrigger>
                <SelectContent>
                  {specialties.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>
        <Field id="title" label={D.titleField} hint={D.titleHint} error={e.title?.message}>
          <Input {...fieldA11y("title", e.title?.message, "hint")} {...form.register("title")} />
        </Field>
      </fieldset>
      <div className="flex min-h-11 items-center gap-2">
        <Controller
          control={form.control}
          name="isActive"
          render={({ field }) => <Checkbox id="isActive" checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />}
        />
        <Label htmlFor="isActive">{D.visible}</Label>
      </div>
      <Field id="bio" label={D.bio} error={e.bio?.message}>
        <Textarea {...fieldA11y("bio", e.bio?.message)} rows={3} disabled={locked} {...form.register("bio")} />
      </Field>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-[0.9375rem] font-medium">{D.scheduleLegend}</legend>
        {schedules.fields.length === 0 && <p className="text-sm text-ink-muted">{D.noSlots}</p>}
        {schedules.fields.map((field, i) => {
          const err = e.schedules?.[i];
          return (
            <div key={field.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-line p-2">
              <Controller
                control={form.control}
                name={`schedules.${i}.day`}
                render={({ field: f }) => (
                  <Select value={String(f.value)} onValueChange={(v) => f.onChange(Number(v))}>
                    <SelectTrigger aria-label={fmt(D.dayN, { n: i + 1 })} className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {t.days.map((n, d) => (
                        <SelectItem key={d} value={String(d)}>
                          {n}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <Input type="time" dir="ltr" aria-label={fmt(D.fromN, { n: i + 1 })} className="w-28" {...form.register(`schedules.${i}.startsAt`)} />
              <span aria-hidden>{t.dashboard.hours.to}</span>
              <Input type="time" dir="ltr" aria-label={fmt(D.toN, { n: i + 1 })} className="w-28" {...form.register(`schedules.${i}.endsAt`)} />
              <Input
                aria-label={fmt(D.noteN, { n: i + 1 })}
                placeholder={D.notePlaceholder}
                className="min-w-32 flex-1"
                {...form.register(`schedules.${i}.note`)}
              />
              <Button type="button" variant="ghost" size="icon" onClick={() => schedules.remove(i)} aria-label={fmt(D.removeSlot, { n: i + 1 })}>
                <Trash2 aria-hidden />
              </Button>
              {(err?.startsAt || err?.endsAt) && (
                <p role="alert" className="w-full text-sm text-destructive">
                  {translateMessage(t, err.startsAt?.message ?? err.endsAt?.message)}
                </p>
              )}
            </div>
          );
        })}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => schedules.append({ day: 0, startsAt: "09:00", endsAt: "13:00", note: "" })}
        >
          <Plus aria-hidden />
          {D.addSlot}
        </Button>
      </fieldset>

      {doctor && doctor.canEditProfile && (
        <ImageUpload label={D.photo} value={doctor.photo} maxDimension={400} onUpload={(d) => setDoctorPhotoAction(doctor.id, d)} />
      )}

      <FormMessage status={status?.ok ? null : status} />
      <DialogFooter>
        <Button type="submit" disabled={pending}>
          {pending ? t.common.saving : doctor ? t.common.save : D.submitAdd}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** البحث عن طبيب مسجّل في المنصة وربطه بمنشأتك */
function LinkDoctorDialog({
  open,
  onOpenChange,
  onLinked,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLinked: () => void;
}) {
  const { t, locale } = useI18n();
  const D = t.dashboard.doctors;
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<DoctorLinkCandidate[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const sep = locale === "ar" ? "، " : ", ";

  function search() {
    setError(null);
    startTransition(async () => {
      try {
        setResults(await searchDoctorsToLinkAction(query));
      } catch {
        setError("network");
      }
    });
  }

  function link(id: string) {
    startTransition(async () => {
      try {
        const r = await linkDoctorAction(id);
        if (r.ok) {
          setQuery("");
          setResults(null);
          onLinked();
        } else setError(r.error);
      } catch {
        setError("network");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{D.linkTitle}</DialogTitle>
          <DialogDescription>{D.linkDescription}</DialogDescription>
        </DialogHeader>
        <form
          className="flex gap-2"
          onSubmit={(ev) => {
            ev.preventDefault();
            search();
          }}
        >
          <Label htmlFor="link-q" className="sr-only">
            {D.linkSearchLabel}
          </Label>
          <Input id="link-q" value={query} onChange={(ev) => setQuery(ev.target.value)} placeholder={D.linkPlaceholder} autoFocus />
          <Button type="submit" variant="outline" disabled={pending || query.trim().length < 2}>
            <Search aria-hidden />
            {t.common.search}
          </Button>
        </form>
        {error && <FormMessage status={{ ok: false, message: error }} />}
        {results && results.length === 0 && <p className="text-sm text-ink-muted">{D.linkNotFound}</p>}
        {results && results.length > 0 && (
          <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto">
            {results.map((r) => (
              <li key={r.id} className="flex items-center gap-3 rounded-lg border border-line p-3">
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold">
                    {t.common.doctorPrefix} {pickName(locale, r.fullName, r.fullNameEn)}
                  </span>
                  <span className="text-sm text-ink-muted">
                    {pickName(locale, r.specialty.name, r.specialty.nameEn)}
                    {r.title ? ` · ${r.title}` : ""}
                  </span>
                  {r.places.length > 0 && (
                    <span className="truncate text-sm text-ink-muted">
                      {fmt(D.linkWorksIn, { list: r.places.map((p) => pickName(locale, p.name, p.nameEn)).join(sep) })}
                    </span>
                  )}
                </div>
                <Button size="sm" onClick={() => link(r.id)} disabled={pending}>
                  {D.link}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
