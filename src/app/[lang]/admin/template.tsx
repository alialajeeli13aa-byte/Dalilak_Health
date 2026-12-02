import type { ReactNode } from "react";
import { PageTransition } from "@/components/layout/page-transition";

// الغلاف يكرر تخطيط <main> (عمود بفراغ 6) حتى لا يتغير ترتيب العناصر
export default function Template({ children }: { children: ReactNode }) {
  return <PageTransition className="flex min-w-0 flex-col gap-6">{children}</PageTransition>;
}
