import type { ReactNode } from "react";

/**
 * ظهور الصفحة عند التنقّل: تلاشٍ قصير (globals.css: .page-enter). يُستعمل في template.tsx لأن القالب
 * يُعاد إنشاؤه مع كل تنقّل (الـ layout يبقى ثابتاً).
 * شفافية فقط دون تحريك: أي transform على الغلاف يكسر العناصر الثابتة داخله (شريط الأزرار السفلي، الخريطة).
 * لم نستعمل <ViewTransition>: في التجربة كانت لقطات العناصر المسمّاة تظهر فارغة أثناء تنقّل Next، فتومض الشاشة.
 */
export function PageTransition({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={`page-enter ${className ?? ""}`}>{children}</div>;
}
