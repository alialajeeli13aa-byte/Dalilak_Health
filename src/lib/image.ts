"use client";

import { MAX_IMAGE_BYTES } from "@/lib/validation";

/**
 * ضغط الصورة في المتصفح قبل الرفع: WebP، أكبر بُعد maxDimension، وحد أقصى ~300KB.
 * يقلّل الجودة ثم الأبعاد حتى يصل إلى الحجم المطلوب.
 */
export async function compressImage(
  file: File,
  { maxDimension = 1600, maxBytes = MAX_IMAGE_BYTES }: { maxDimension?: number; maxBytes?: number } = {},
): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("notImage");
  const bitmap = await createImageBitmap(file);
  try {
    let scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    for (let attempt = 0; attempt < 6; attempt++) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("unsupported");
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      for (const quality of [0.82, 0.7, 0.58, 0.46]) {
        const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", quality));
        if (blob && blob.size <= maxBytes) return blobToDataUrl(blob);
      }
      scale *= 0.75;
    }
    throw new Error("tooLarge");
  } finally {
    bitmap.close();
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("readFailed"));
    reader.readAsDataURL(blob);
  });
}
