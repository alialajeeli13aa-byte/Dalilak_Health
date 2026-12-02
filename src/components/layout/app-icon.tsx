// أيقونة التطبيق (PNG عبر ImageResponse): دبوس أصفر بعلامة زائد على لوح الإرشاد الداكن (CLAUDE.md §4)
export function AppIcon({ size, maskable = false }: { size: number; maskable?: boolean }) {
  // الأيقونة القابلة للقص تحتاج هامش أمان ~20%
  const pin = Math.round(size * (maskable ? 0.5 : 0.66));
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
      <svg width={pin} height={pin} viewBox="0 0 32 32">
        <path d="M16 2C10 2 5.5 6.6 5.5 12.4 5.5 20 16 30 16 30s10.5-10 10.5-17.6C26.5 6.6 22 2 16 2Z" fill="#F5B800" />
        <path d="M14.4 7.5h3.2v3.3h3.3v3.2h-3.3v3.3h-3.2V14h-3.3v-3.2h3.3Z" fill="#0E2A30" />
      </svg>
    </div>
  );
}
