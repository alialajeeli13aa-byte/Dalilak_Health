import type { FacilityType } from "@/lib/strings";
import { cn } from "@/lib/utils";
import { typeShapeInverseMarkup, typeShapeMarkup } from "./type-shapes";

/** inverse: الشكل أبيض والرمز ملوّن، فوق خلفية بلون القسم */
export function TypeIcon({
  type,
  className = "size-6",
  inverse = false,
}: {
  type: FacilityType;
  className?: string;
  inverse?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden
      className={className}
      // محتوى ثابت من type-shapes، مش من المستخدم
      dangerouslySetInnerHTML={{ __html: inverse ? typeShapeInverseMarkup(type) : typeShapeMarkup(type) }}
    />
  );
}

/**
 * المربع الرمزي للقسم (مثل لافتة الطابق): الشكل المصمت بلون القسم مع رمزه الأبيض.
 * الشكل يختلف لكل قسم حتى لا يعتمد التمييز على اللون وحده (CLAUDE.md §4).
 */
export function TypeBadgeIcon({ type, size = "md" }: { type: FacilityType; size?: "md" | "lg" }) {
  return (
    <span aria-hidden className={cn("flex shrink-0 items-center justify-center", size === "md" ? "size-12" : "size-16")}>
      <TypeIcon type={type} className="size-full" />
    </span>
  );
}
