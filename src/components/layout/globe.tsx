/**
 * كرة أرضية تدور (زر «الخريطة» في شاشة الدخول، بطلب صاحب المشروع).
 * القارات شريط مكرر يتحرك داخل دائرة من الغرب إلى الشرق، وخطوط العرض ثابتة فتعطي إحساس الكرة،
 * وليبيا نقطة صفراء («أنت هنا»). ألوان مسطّحة دون تدرج. الحركة في globals.css (.globe-spin)
 * وتتوقف مع prefers-reduced-motion. أحادية اللون (currentColor) فتأخذ لون النص حولها.
 */

/** عرض الشريط الواحد من القارات؛ الحركة تزيحه بهذا المقدار ثم تعيد */
const PERIOD = 80;

function Land() {
  return (
    <>
      {/* الأمريكتان */}
      <path d="M6 12Q10 7 18 9Q22 11 19 16Q16 18 15 22Q12 22 10 19Q6 17 6 12Z" />
      <path d="M15 25Q20 24 21 28Q20 34 16 39Q14 35 14 30Q13 27 15 25Z" />
      {/* أوروبا وأفريقيا */}
      <path d="M38 10Q44 8 48 11Q46 14 41 14Q37 13 38 10Z" />
      <path d="M37 17Q44 15 49 18Q51 23 47 28Q45 34 42 37Q40 32 39 27Q35 23 37 17Z" />
      {/* آسيا وأستراليا */}
      <path d="M50 9Q58 5 68 8Q75 11 72 16Q68 19 62 19Q59 23 56 22Q53 18 51 16Q48 12 50 9Z" />
      <path d="M57 22Q60 22 60 26Q58 28 57 22Z" />
      <path d="M64 30Q70 29 72 33Q69 36 64 34Q62 32 64 30Z" />
      {/* ليبيا: «أنت هنا» */}
      <circle cx="43" cy="19.5" r="1.8" fill="var(--signal)" />
    </>
  );
}

export function Globe({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={className}>
      <defs>
        <clipPath id="globe-clip">
          <circle cx="24" cy="24" r="19" />
        </clipPath>
      </defs>
      <g clipPath="url(#globe-clip)">
        <g className="globe-spin" fill="currentColor">
          <Land />
          <g transform={`translate(${PERIOD} 0)`}>
            <Land />
          </g>
        </g>
        {/* خطوط العرض والطول (ثابتة) */}
        <g fill="none" stroke="currentColor" strokeWidth="1" opacity="0.35">
          <path d="M4 24H44" />
          <path d="M7 15Q24 19 41 15" />
          <path d="M7 33Q24 29 41 33" />
          <ellipse cx="24" cy="24" rx="8" ry="20" />
        </g>
        {/* ظل جانبي مسطّح يعطي العمق */}
        <path d="M24 4A20 20 0 0 1 24 44A13 20 0 0 0 24 4Z" fill="var(--board)" opacity="0.35" />
      </g>
      <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
