"use client";

import "./globals.css";
import { getDictionary } from "@/i18n";

/**
 * آخر خط دفاع: يظهر فقط إذا تعطّل الـ layout الجذري نفسه (فلا يتوفر القاموس ولا اللغة)،
 * لذلك يعرض الرسالة باللغتين.
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const ar = getDictionary("ar");
  const en = getDictionary("en");
  return (
    <html lang="ar" dir="rtl">
      <body className="grid min-h-dvh place-items-center bg-bg p-4 text-ink">
        <main role="alert" className="flex w-full max-w-md flex-col gap-3 rounded-card border border-line bg-surface p-6 shadow-card">
          <h1 className="text-xl font-semibold">{ar.errorPage.title}</h1>
          <p className="text-ink-muted">{ar.errorPage.body}</p>
          <div dir="ltr" lang="en" className="flex flex-col gap-1 border-t border-line pt-3 text-start">
            <p className="font-semibold">{en.errorPage.title}</p>
            <p className="text-ink-muted">{en.errorPage.body}</p>
          </div>
          <button
            type="button"
            onClick={reset}
            className="h-11 self-start rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {ar.common.retry} · {en.common.retry}
          </button>
        </main>
      </body>
    </html>
  );
}
