"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { Button } from "@/components/ui/button";

export type ThemeChoice = "system" | "light" | "dark";
const KEY = "theme";

/**
 * يُحقن في <head> قبل الرسم لتجنب وميض الألوان.
 * الافتراضي فاتح (data-theme="light" في الـ HTML)؛ الداكن أو "حسب الجهاز" باختيار المستخدم.
 */
export const themeInitScript = `try{var t=localStorage.getItem("${KEY}");var r=document.documentElement;if(t==="dark")r.dataset.theme="dark";else if(t==="system")delete r.dataset.theme}catch(e){}`;

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", listener);
  };
}

function readChoice(): ThemeChoice {
  const t = document.documentElement.dataset.theme;
  return t === "light" || t === "dark" ? t : "system";
}

function readResolved(): "light" | "dark" {
  const choice = readChoice();
  if (choice !== "system") return choice;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function setTheme(choice: ThemeChoice) {
  const root = document.documentElement;
  if (choice === "system") delete root.dataset.theme;
  else root.dataset.theme = choice;
  try {
    if (choice === "light") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, choice);
  } catch {
    // التخزين مقفل (وضع التصفح الخاص) — يبقى الاختيار للجلسة الحالية فقط
  }
  listeners.forEach((l) => l());
}

export function useTheme(): ThemeChoice {
  return useSyncExternalStore(subscribe, readChoice, () => "light");
}

/** المظهر الفعلي بعد احتساب "حسب الجهاز" — تحتاجه الخريطة لاختيار البلاطات */
export function useResolvedTheme(): "light" | "dark" {
  return useSyncExternalStore(subscribe, readResolved, () => "light");
}

/** زر ظاهر للتبديل بين الفاتح والداكن */
export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useI18n();
  const resolved = useResolvedTheme();
  const next = resolved === "dark" ? "light" : "dark";
  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
      onClick={() => setTheme(next)}
      aria-label={`${t.settings.toggleTheme}: ${next === "dark" ? t.settings.dark : t.settings.light}`}
      title={t.settings.toggleTheme}
    >
      {resolved === "dark" ? <Sun aria-hidden /> : <Moon aria-hidden />}
    </Button>
  );
}
