import type { NextConfig } from "next";
import { withSerwist } from "@serwist/turbopack";

const nextConfig: NextConfig = {
  // مجلد بناء بديل اختياري (مثلاً لبناء نسخة اختبار دون لمس خادم يعمل من .next)
  distDir: process.env.NEXT_DIST_DIR || ".next",
  cacheComponents: true,
  images: {
    // صور المنشآت والأطباء في Supabase Storage (حاوية facility-media العامة)
    remotePatterns: process.env.NEXT_PUBLIC_SUPABASE_URL
      ? [{ protocol: "https", hostname: new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname, pathname: "/storage/v1/object/public/**" }]
      : [],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // رؤوس أمان أساسية لكل الصفحات
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          // منع عرض الموقع داخل إطار في موقع آخر (حماية من خداع النقر)
          { key: "X-Frame-Options", value: "DENY" },
          // يرسل الأصل فقط للمواقع الأخرى (مزوّد البلاطات يحتاجه)
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=(), payment=()" },
        ],
      },
    ];
  },
  experimental: {
    // الصور والمستندات تُرسل من النماذج كـ data URL ثم تُرفع إلى Supabase Storage: ملف PDF للترخيص أو الإيصال حتى 2MB
    serverActions: { bodySizeLimit: "4mb" },
    // ترقية أمان Next.js (16.4.3 → 16.4.6)
    agentUpgrade: "security",
  },
};

// الـ service worker للإنتاج فقط: في التطوير كان يعيد البناء باستمرار ويعيد تحميل الصفحة بلا توقف
export default process.env.NODE_ENV === "development" ? nextConfig : withSerwist(nextConfig);
