/**
 * الشعار: لوح إرشاد داكن عليه دبوس أصفر بعلامة زائد — «أنت هنا» (CLAUDE.md §4).
 * فوق خلفية بلون اللوح يذوب المربع ويبقى الدبوس وحده.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <rect width="32" height="32" rx="7" fill="var(--board)" />
      <path d="M16 4.5c-4.4 0-7.7 3.4-7.7 7.7 0 5.6 7.7 13.3 7.7 13.3s7.7-7.7 7.7-13.3c0-4.3-3.3-7.7-7.7-7.7Z" fill="var(--signal)" />
      <path d="M14.8 8.6h2.4v2.5h2.5v2.4h-2.5V16h-2.4v-2.5h-2.5v-2.4h2.5Z" fill="var(--board)" />
    </svg>
  );
}
