"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Images, Trash2 } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/config";
import { plural } from "@/i18n";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/dashboard/form-parts";
import { compressImage } from "@/lib/image";
import { addPhotoAction, deletePhotoAction } from "@/actions/dashboard";

export function GalleryManager({ photos, max }: { photos: { id: string; url: string }[]; max: number }) {
  const { t, locale } = useI18n();
  const G = t.dashboard.gallery;
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const remaining = max - photos.length;

  function upload(files: FileList | null) {
    if (!files?.length) return;
    const list = [...files].slice(0, remaining);
    setStatus(null);
    startTransition(async () => {
      let done = 0;
      for (const file of list) {
        try {
          const dataUrl = await compressImage(file);
          const r = await addPhotoAction(dataUrl);
          if (!r.ok) {
            setStatus({ ok: false, message: r.error });
            break;
          }
          done++;
        } catch (e) {
          const key = e instanceof Error ? e.message : "";
          setStatus({
            ok: false,
            message:
              key === "notImage" || key === "unsupported" || key === "tooLarge" || key === "readFailed" ? t.image[key] : "generic",
          });
          break;
        }
      }
      if (done > 0) setStatus({ ok: true, message: plural(locale, done, G.uploaded) });
      if (input.current) input.current.value = "";
      router.refresh();
    });
  }

  function remove(id: string, n: number) {
    if (!window.confirm(fmt(G.confirmDelete, { n }))) return;
    startTransition(async () => {
      const r = await deletePhotoAction(id);
      setStatus(r.ok ? { ok: true, message: G.deleted } : { ok: false, message: r.error });
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => input.current?.click()} disabled={pending || remaining <= 0}>
          <ImagePlus aria-hidden />
          {pending ? G.uploading : G.upload}
        </Button>
        {remaining <= 0 && <span className="text-sm text-ink-muted">{G.maxReached}</span>}
        <input ref={input} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => upload(e.target.files)} />
      </div>
      <FormMessage status={status} />
      {photos.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-line bg-surface p-8 text-center text-ink-muted">
          <span className="grid size-12 place-items-center rounded-lg bg-primary-soft text-primary">
            <Images aria-hidden className="size-6" />
          </span>
          {G.empty}
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((p, i) => (
            <li key={p.id} className="group relative aspect-square overflow-hidden rounded-card border border-line bg-muted">
              <Image src={p.url} alt={fmt(G.photoN, { n: i + 1 })} fill unoptimized className="object-cover" sizes="25vw" />
              <Button
                variant="outline"
                size="icon"
                className="absolute end-2 top-2 bg-surface/90"
                onClick={() => remove(p.id, i + 1)}
                disabled={pending}
                aria-label={fmt(G.deleteAria, { n: i + 1 })}
              >
                <Trash2 aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
