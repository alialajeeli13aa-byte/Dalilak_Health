"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { z } from "zod";
import type { ActionResult } from "@/types/domain";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { pickName } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, fieldA11y, FormMessage, Panel } from "@/components/dashboard/form-parts";
import { zodResolver } from "@/lib/forms";
import { useActionSubmit } from "@/lib/use-action-form";
import { citySchema, type CityInput } from "@/lib/validation";

type Item = { id: string; name: string; nameEn: string; slug: string; lat?: number; lng?: number };
type Output = z.output<typeof citySchema>;

/**
 * إدارة قائمة بسيطة (خدمات، تخصصات، مدن): إضافة وتعديل وحذف.
 * للمدن نضيف الإحداثيات (مركز المدينة).
 */
export function CatalogManager({
  items,
  withCoordinates = false,
  save,
  remove,
  noun,
}: {
  items: Item[];
  withCoordinates?: boolean;
  save: (id: string | null, data: CityInput) => Promise<ActionResult>;
  remove: (id: string) => Promise<ActionResult>;
  noun: string;
}) {
  const { t, locale } = useI18n();
  const C = t.admin.catalog;
  const router = useRouter();
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const label = (item: Item) => pickName(locale, item.name, item.nameEn);

  function del(item: Item) {
    if (!window.confirm(fmt(C.confirmDelete, { name: label(item) }))) return;
    setError(null);
    startTransition(async () => {
      try {
        const r = await remove(item.id);
        if (!r.ok) setError(r.error);
        router.refresh();
      } catch {
        setError("network");
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {editing === null ? (
        <Button className="self-start" onClick={() => setEditing("new")}>
          <Plus aria-hidden />
          {fmt(C.add, { noun })}
        </Button>
      ) : (
        <Panel title={editing === "new" ? fmt(C.addTitle, { noun }) : fmt(C.editTitle, { name: label(editing) })}>
          <ItemForm
            key={editing === "new" ? "new" : editing.id}
            item={editing === "new" ? null : editing}
            withCoordinates={withCoordinates}
            save={save}
            onDone={() => {
              setEditing(null);
              router.refresh();
            }}
            onCancel={() => setEditing(null)}
          />
        </Panel>
      )}
      {error && <FormMessage status={{ ok: false, message: error }} />}
      <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface shadow-card">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2 px-4 py-2">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium">{label(item)}</span>
              <span className="truncate text-xs text-ink-muted">{locale === "ar" ? item.nameEn : item.name}</span>
            </span>
            <span className="hidden text-sm text-ink-muted sm:inline" dir="ltr">
              {item.slug}
            </span>
            <Button variant="ghost" size="icon" onClick={() => setEditing(item)} aria-label={fmt(C.editAria, { name: label(item) })}>
              <Pencil aria-hidden />
            </Button>
            <Button variant="ghost" size="icon" disabled={pending} onClick={() => del(item)} aria-label={fmt(C.deleteAria, { name: label(item) })}>
              <Trash2 aria-hidden />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ItemForm({
  item,
  withCoordinates,
  save,
  onDone,
  onCancel,
}: {
  item: Item | null;
  withCoordinates: boolean;
  save: (id: string | null, data: CityInput) => Promise<ActionResult>;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const C = t.admin.catalog;
  // المخطط الأساسي لا يتضمن إحداثيات؛ نعطي قيماً افتراضية داخل ليبيا عند عدم الحاجة إليها
  const form = useForm<CityInput, unknown, Output>({
    resolver: zodResolver(citySchema),
    defaultValues: {
      name: item?.name ?? "",
      nameEn: item?.nameEn ?? "",
      slug: item?.slug ?? "",
      lat: item?.lat ?? 32.88,
      lng: item?.lng ?? 13.19,
    },
  });
  const { onSubmit, pending, status } = useActionSubmit(form, (d) => save(item?.id ?? null, d), t.common.saved, onDone);
  const e = form.formState.errors;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="item-name" label={C.name} error={e.name?.message}>
          <Input {...fieldA11y("item-name", e.name?.message)} dir="rtl" lang="ar" {...form.register("name")} />
        </Field>
        <Field id="item-name-en" label={C.nameEn} error={e.nameEn?.message}>
          <Input {...fieldA11y("item-name-en", e.nameEn?.message)} dir="ltr" lang="en" {...form.register("nameEn")} />
        </Field>
        <Field id="item-slug" label={C.slug} hint={C.slugHint} error={e.slug?.message}>
          <Input {...fieldA11y("item-slug", e.slug?.message, "hint")} dir="ltr" {...form.register("slug")} />
        </Field>
        {withCoordinates && (
          <>
            <Field id="item-lat" label={C.lat} error={e.lat?.message}>
              <Input
                {...fieldA11y("item-lat", e.lat?.message)}
                type="number"
                step="0.0001"
                dir="ltr"
                {...form.register("lat", { valueAsNumber: true })}
              />
            </Field>
            <Field id="item-lng" label={C.lng} error={e.lng?.message}>
              <Input
                {...fieldA11y("item-lng", e.lng?.message)}
                type="number"
                step="0.0001"
                dir="ltr"
                {...form.register("lng", { valueAsNumber: true })}
              />
            </Field>
          </>
        )}
      </div>
      <FormMessage status={status?.ok ? null : status} />
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? t.common.saving : C.save}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t.common.cancel}
        </Button>
      </div>
    </form>
  );
}
