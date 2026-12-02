import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * الرسومات (public/illustrations): شخصيات مسطّحة بألوان الهوية، مستوحاة من أسلوب التطبيقات الصحية الودودة.
 * لاستبدال رسمة: ضع الملف الجديد بالاسم نفسه، أو غيّر امتداده هنا (مثلاً .png).
 */
const ILLUSTRATIONS = {
  "empty-search": { src: "/illustrations/empty-search.svg", width: 320, height: 220 },
  "night-pharmacy": { src: "/illustrations/night-pharmacy.svg", width: 320, height: 220 },
  offline: { src: "/illustrations/offline.svg", width: 320, height: 220 },
  "not-found": { src: "/illustrations/not-found.svg", width: 320, height: 220 },
  "report-sent": { src: "/illustrations/report-sent.svg", width: 320, height: 220 },
  "visiting-doctor": { src: "/illustrations/visiting-doctor.svg", width: 320, height: 220 },
  "doctor-portrait": { src: "/illustrations/doctor-portrait.svg", width: 320, height: 260 },
  "welcome-facilities": { src: "/illustrations/welcome-facilities.svg", width: 320, height: 230 },
} as const;

export type IllustrationName = keyof typeof ILLUSTRATIONS;

/** زخرفية دائماً: النص المجاور يحمل المعنى، فلا وصف بديل */
export function Illustration({ name, className, priority = false }: { name: IllustrationName; className?: string; priority?: boolean }) {
  const { src, width, height } = ILLUSTRATIONS[name];
  return (
    <Image
      src={src}
      alt=""
      aria-hidden
      width={width}
      height={height}
      unoptimized
      priority={priority}
      className={cn("h-auto select-none", className)}
    />
  );
}

/** حالة فارغة: رسمة ثم رسالة توجّه المستخدم ثم الأفعال الممكنة */
export function EmptyState({
  illustration,
  title,
  children,
  actions,
  className,
}: {
  illustration: IllustrationName;
  title?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-3 rounded-card border border-line bg-surface px-5 pt-4 pb-5 text-center", className)}>
      <Illustration name={illustration} className="w-full max-w-[240px]" />
      {title && <p className="text-lg font-semibold">{title}</p>}
      {children && <div className="max-w-md text-ink-muted">{children}</div>}
      {actions && <div className="flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  );
}
