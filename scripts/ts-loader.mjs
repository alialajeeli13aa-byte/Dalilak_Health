// يسمح لـ Node بتشغيل ملفات المشروع (TypeScript) مباشرة في السكربتات:
// يحوّل "@/..." والاستيراد دون امتداد، ويتجاوز "server-only" ووحدات Next الخاصة بالتشغيل.
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
    if (spec === "next/root-params") return { url: "data:text/javascript,export async function lang(){throw new Error('outside Next')}", shortCircuit: true };
    if (/^next\/[a-z-]+$/.test(spec)) return next(`${spec}.js`, ctx);
    let target = null;
    if (spec.startsWith("@/")) target = path.join(SRC, spec.slice(2));
    else if ((spec.startsWith("./") || spec.startsWith("../")) && ctx.parentURL?.startsWith("file:") && !path.extname(spec)) {
      target = path.resolve(path.dirname(fileURLToPath(ctx.parentURL)), spec);
    }
    if (target) {
      for (const c of [`${target}.ts`, `${target}.tsx`, path.join(target, "index.ts")]) {
        if (existsSync(c)) return { url: pathToFileURL(c).href, shortCircuit: true };
      }
    }
    return next(spec, ctx);
  },
});
