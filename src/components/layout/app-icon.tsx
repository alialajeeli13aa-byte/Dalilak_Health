import { MARK_HERE, MARK_LETTER, MARK_PLATE } from "./brand-mark";

// أيقونة التطبيق (PNG عبر ImageResponse): العلامة بيضاء على لوح الإرشاد الداكن (CLAUDE.md §4)
export function AppIcon({ size, maskable = false }: { size: number; maskable?: boolean }) {
  // الأيقونة القابلة للقص تحتاج هامش أمان ~20%
  const mark = Math.round(size * (maskable ? 0.56 : 0.7));
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0E2A30",
        borderRadius: maskable ? 0 : Math.round(size * 0.22),
      }}
    >
      <svg width={mark} height={mark} viewBox="0 0 96 96" style={{ marginTop: Math.round(size * 0.02) }}>
        <path d={MARK_PLATE} fill="#FFFFFF" stroke="#FFFFFF" strokeWidth={4} strokeLinejoin="round" />
        <path d={MARK_LETTER} fill="#0E2A30" />
        <rect x={MARK_HERE.x} y={MARK_HERE.y} width={MARK_HERE.size} height={MARK_HERE.size} rx={MARK_HERE.radius} fill="#F5B800" />
      </svg>
    </div>
  );
}
