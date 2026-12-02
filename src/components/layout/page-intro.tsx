import type { ReactNode } from "react";

/** رأس ترحيبي للصفحات العامة: لوح الإرشاد الداكن مع عنوان ومقدمة */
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
    <header className="hero-surface relative overflow-hidden rounded-card px-5 py-7 md:px-10 md:py-10">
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
