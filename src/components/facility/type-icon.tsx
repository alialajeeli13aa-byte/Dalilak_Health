import type { FacilityType } from "@/lib/strings";
import { cn } from "@/lib/utils";
import { TYPE_COLORS, typeShapeMarkup } from "./type-shapes";

export function TypeIcon({ type, className = "size-6" }: { type: FacilityType; className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden
      className={className}
      // محتوى ثابت من type-shapes، مش من المستخدم
      dangerouslySetInnerHTML={{ __html: typeShapeMarkup(type) }}
    />
  );
}

/** أيقونة النوع داخل مربع بخلفية خفيفة من لون النوع (للبطاقات ورؤوس الصفحات) */
export function TypeBadgeIcon({ type, size = "md" }: { type: FacilityType; size?: "md" | "lg" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-xl",
        size === "md" ? "size-11" : "size-16 rounded-2xl",
      )}
      style={{ backgroundColor: `color-mix(in srgb, ${TYPE_COLORS[type]} 11%, transparent)` }}
    >
      <TypeIcon type={type} className={size === "md" ? "size-7" : "size-10"} />
    </span>
  );
}
