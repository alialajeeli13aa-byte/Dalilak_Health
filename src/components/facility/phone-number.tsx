import { formatPhone } from "@/lib/arabic";

/** رقم الهاتف دائماً LTR حتى لا ينقلب داخل النص العربي */
export function PhoneNumber({ phone, className }: { phone: string; className?: string }) {
  return (
    <span dir="ltr" className={className}>
      {formatPhone(phone)}
    </span>
  );
}
