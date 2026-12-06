import type { ReactNode } from "react";
import { Link } from "@/i18n/link";
import { cn } from "@/lib/utils";

/**
 * بطاقة «أيقونة + عنوان + شرح» الموحّدة (على نمط بطاقات الأدوار في شاشة الدخول):
 * دائرة مصمتة فيها الأيقونة، ثم عنوان عريض، ثم سطر شرح أخف.
 *
 * - `tone="surface"`: فوق الخلفية الفاتحة/البطاقات (دائرة بلون النص، وأيقونة بلون السطح).
 * - `tone="board"`: فوق لوح الإرشاد الداكن (دائرة بيضاء، وأيقونة بلون اللوح).
 * - `boxed={false}`: دون إطار البطاقة، داخل لوحة أو قائمة موجودة.
 * - `iconTone`: لون حالة بدل الدائرة المصمتة (مفتوح، مقفل، بانتظار المراجعة).
 */
type IconTone = "solid" | "open" | "muted" | "closing";

const ICON_TONE: Record<Exclude<IconTone, "solid">, string> = {
  open: "bg-open/15 text-open-text",
  muted: "bg-muted text-ink-muted",
  closing: "bg-closing/15 text-closing-text",
};

export function IconCard({
  icon,
  title,
  description,
  children,
  trailing,
  href,
  tone = "surface",
  iconTone = "solid",
  boxed = true,
  className,
}: {
  icon: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** محتوى إضافي تحت الشرح (شارة حالة، تاريخ...) */
  children?: ReactNode;
  /** عنصر في نهاية السطر (سهم، زر) */
  trailing?: ReactNode;
  href?: string;
  tone?: "surface" | "board";
  iconTone?: IconTone;
  boxed?: boolean;
  className?: string;
}) {
  const onBoard = tone === "board";
  const classes = cn(
    "flex items-start gap-3 text-start",
    boxed && "rounded-card p-3",
    boxed && (onBoard ? "bg-[var(--board-raised)]" : "border border-line bg-surface"),
    href &&
      "transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary " +
        (onBoard ? "hover:bg-board-ink/15" : "hover:border-primary/40"),
    className,
  );

  const content = (
    <>
      <span
        aria-hidden
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-full [&_svg]:size-5",
          iconTone === "solid" ? (onBoard ? "bg-board-ink text-board" : "bg-ink text-surface") : ICON_TONE[iconTone],
        )}
      >
        {icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm font-bold">{title}</span>
        {description && (
          <span className={cn("text-xs", onBoard ? "text-board-ink/80" : "text-ink-muted")}>{description}</span>
        )}
        {children}
      </span>
      {trailing && <span className="shrink-0 self-center">{trailing}</span>}
    </>
  );

  return href ? (
    <Link href={href} className={classes}>
      {content}
    </Link>
  ) : (
    <div className={classes}>{content}</div>
  );
}
