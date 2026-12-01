import type { ReactNode } from "react";

/** رأس ترحيبي للصفحات العامة: تدرج أزرق مع سطر تمهيدي وعنوان ومقدمة */
export function PageIntro({
  icon,
  eyebrow,
  title,
  intro,
  children,
}: {
  icon?: ReactNode;
  eyebrow?: string;
  title: string;
  intro?: string;
  children?: ReactNode;
}) {
  return (
    <header className="hero-surface relative overflow-hidden rounded-card px-5 py-7 shadow-card md:px-10 md:py-10">
      {/* دوائر زخرفية خفيفة */}
      <span aria-hidden className="pointer-events-none absolute -end-16 -top-16 size-56 rounded-full bg-white/10" />
      <span aria-hidden className="pointer-events-none absolute -bottom-20 end-24 size-40 rounded-full bg-white/5" />
      <div className="relative flex max-w-2xl flex-col gap-2.5">
        {eyebrow && (
          <p className="flex w-fit items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-semibold backdrop-blur-sm">
            {icon}
            {eyebrow}
          </p>
        )}
        <h1 className="text-[1.75rem] leading-tight font-bold md:text-[2.25rem]">{title}</h1>
        {intro && <p className="text-white/85 md:text-lg">{intro}</p>}
        {children}
      </div>
    </header>
  );
}
