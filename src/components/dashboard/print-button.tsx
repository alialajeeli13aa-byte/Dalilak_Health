"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

/** طباعة الصفحة أو حفظها PDF من نافذة الطباعة في المتصفح */
export function PrintButton({ label }: { label: string }) {
  return (
    <Button type="button" variant="outline" className="text-sm" onClick={() => window.print()}>
      <Printer aria-hidden /> {label}
    </Button>
  );
}
