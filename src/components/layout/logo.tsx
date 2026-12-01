/** شعار: دبوس خريطة بعلامة زائد — بتدرج من --primary إلى --accent-2 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <defs>
        <linearGradient id="dalilak-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--primary)" />
          <stop offset="1" stopColor="var(--accent-2)" />
        </linearGradient>
      </defs>
      <path
        d="M16 2C10 2 5.5 6.6 5.5 12.4 5.5 20 16 30 16 30s10.5-10 10.5-17.6C26.5 6.6 22 2 16 2Z"
        fill="url(#dalilak-logo)"
      />
      <path d="M14.4 7.5h3.2v3.3h3.3v3.2h-3.3v3.3h-3.2V14h-3.3v-3.2h3.3Z" fill="#ffffff" />
    </svg>
  );
}
