import Image from "next/image";
import { UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

export function DoctorAvatar({ photo, size = "md" }: { photo: string | null; size?: "md" | "lg" }) {
  const cls = size === "md" ? "size-12" : "size-20";
  if (photo) {
    return (
      <Image
        src={photo}
        alt=""
        width={size === "md" ? 48 : 80}
        height={size === "md" ? 48 : 80}
        unoptimized={photo.startsWith("data:")}
        className={cn(cls, "shrink-0 rounded-full object-cover")}
      />
    );
  }
  return (
    <span aria-hidden className={cn(cls, "flex shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary")}>
      <UserRound className={size === "md" ? "size-6" : "size-10"} />
    </span>
  );
}
