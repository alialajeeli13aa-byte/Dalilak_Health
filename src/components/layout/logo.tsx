import { MARK_HERE, MARK_LETTER, MARK_PLATE } from "./brand-mark";

/**
 * الشعار: لوح إرشاد مدبّب يشير إلى الأسفل (هو نفسه دبوس الخريطة)، فيه حرف الدال
 * ومربع «أنت هنا» الأصفر (CLAUDE.md §4).
 * فوق اللوح الداكن (`bg-board` و `.hero-surface`) يصير اللوح أبيض والحرف داكناً عبر
 * `--logo-plate` و `--logo-ink` في globals.css.
 */
export function Logo({ className, animated = false }: { className?: string; animated?: boolean }) {
  // `animated`: حركة دخول قصيرة مرة واحدة (globals.css: .logo-animated) — في شاشة الدخول فقط.
  const svgClass = animated ? ["logo-animated", className].filter(Boolean).join(" ") : className;
  return (
    <svg viewBox="0 0 96 96" aria-hidden className={svgClass}>
      <path
        className="logo-plate"
        d={MARK_PLATE}
        fill="var(--logo-plate, var(--board))"
        stroke="var(--logo-plate, var(--board))"
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <path className="logo-letter" d={MARK_LETTER} fill="var(--logo-ink, #FFFFFF)" />
      <rect
        className="logo-here"
        x={MARK_HERE.x}
        y={MARK_HERE.y}
        width={MARK_HERE.size}
        height={MARK_HERE.size}
        rx={MARK_HERE.radius}
        fill="var(--signal)"
      />
    </svg>
  );
}
