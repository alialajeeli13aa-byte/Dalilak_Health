import type { ReactNode } from "react";
import { PageTransition } from "@/components/layout/page-transition";

export default function Template({ children }: { children: ReactNode }) {
  return <PageTransition className="flex min-h-dvh min-w-0 flex-1 flex-col">{children}</PageTransition>;
}
