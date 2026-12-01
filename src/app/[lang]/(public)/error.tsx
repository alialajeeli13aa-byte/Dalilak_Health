"use client";

import { ErrorState } from "@/components/layout/error-state";

export default function PublicError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="mx-auto w-full max-w-5xl px-4 py-10">
      <ErrorState reset={reset} />
    </main>
  );
}
