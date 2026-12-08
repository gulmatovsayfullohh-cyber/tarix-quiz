import { create } from "zustand";
import type { Lang } from "@/types";
import { detectBrowserLang } from "@/lib/i18n";

interface SettingsState {
  lang: Lang;
  initialized: boolean;
  setLang: (lang: Lang) => void;
  initLang: () => void;
}

function persistLang(lang: Lang) {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem("app_lang", lang);
      document.cookie = `app_lang=${lang}; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = lang;
    } catch {}
  }
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  lang: "en",
  initialized: false,

  setLang: (lang) => {
    persistLang(lang);
    set({ lang, initialized: true });
  },

  initLang: () => {
    if (get().initialized || typeof window === "undefined") return;
    let resolved: Lang | null = null;
    try {
      const saved = localStorage.getItem("app_lang");
      if (saved === "en" || saved === "ru" || saved === "uz") {
        resolved = saved;
      } else {
        const cookieMatch = document.cookie.match(/(?:^|;\s*)app_lang=(en|ru|uz)/);
        if (cookieMatch) {
          resolved = cookieMatch[1] as Lang;
        }
      }
    } catch {}

    const finalLang = resolved || detectBrowserLang();
    persistLang(finalLang);
    set({ lang: finalLang, initialized: true });
  },
}));
