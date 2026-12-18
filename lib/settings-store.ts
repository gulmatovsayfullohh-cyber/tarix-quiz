import { create } from "zustand";

export type Language = "uz" | "ru";

interface SettingsState {
  lang: Language;
  setLang: (lang: Language) => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  lang: "uz",
  setLang: (lang) => {
    if (typeof window !== "undefined") localStorage.setItem("app_lang", lang);
    if (typeof document !== "undefined") document.documentElement.lang = lang;
    set({ lang });
  },

}));
