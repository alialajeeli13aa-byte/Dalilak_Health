import { createSerwistRoute } from "@serwist/turbopack";

// يبني الـ service worker من src/app/sw.ts ويخدمه على /serwist/sw.js
export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  swSrc: "src/app/sw.ts",
  additionalPrecacheEntries: ["/~offline", "/en/~offline"].map((url) => ({ url, revision: process.env.SW_REVISION || "1" })),
  // نخزّن مسبقاً صفحتي «لا يوجد اتصال» وملفات التنسيق فقط. ملفات الجافاسكربت (نحو 1.8MB، معظمها
  // للوحات التحكم) كانت تُنزَّل كلها في الخلفية عند أول زيارة؛ الآن تُخزَّن عند زيارتها فقط.
  manifestTransforms: [
    async (entries) => ({
      manifest: entries.filter((e) => e.url.includes("~offline") || e.url.split("?")[0].endsWith(".css")),
      warnings: [],
    }),
  ],
  useNativeEsbuild: true,
});
