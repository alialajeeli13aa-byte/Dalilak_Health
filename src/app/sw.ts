/// <reference lib="webworker" />
import { defaultCache } from "@serwist/turbopack/worker";
import { NetworkOnly, Serwist, type PrecacheEntry, type SerwistGlobalConfig } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

// صفحات اللوحات فيها بيانات خاصة: لا تُخزَّن على الجهاز (باللغتين)
const PRIVATE_PATHS = ["/dashboard", "/admin", "/login", "/register"].flatMap((p) => [p, `/en${p}`]);

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      matcher: ({ url, sameOrigin }) => sameOrigin && PRIVATE_PATHS.some((p) => url.pathname.startsWith(p)),
      handler: new NetworkOnly(),
    },
    {
      matcher: ({ url, sameOrigin }) => sameOrigin && (url.pathname === "/api/events" || url.pathname === "/api/me"),
      handler: new NetworkOnly(),
    },
    ...defaultCache,
  ],
  fallbacks: {
    entries: [
      {
        url: "/en/~offline",
        matcher: ({ request }) => request.destination === "document" && new URL(request.url).pathname.startsWith("/en"),
      },
      {
        url: "/~offline",
        matcher: ({ request }) => request.destination === "document",
      },
    ],
  },
});

serwist.addEventListeners();
