"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import type { Lang } from "@/types";
import { detectBrowserLang } from "@/lib/i18n";

interface SettingsState {
  lang: Lang;
  initialized: boolean;
  setLang: (lang: Lang) => void;
  initLang: () => void;
}

const SettingsContext = createContext<SettingsState | null>(null);

function isLang(value: string | undefined): value is Lang {
  return value === "en" || value === "ru" || value === "uz";
}

function persistLang(lang: Lang) {
  try {
    localStorage.setItem("app_lang", lang);
    document.cookie = `app_lang=${lang}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.lang = lang;
  } catch {
    // Language changes still apply for the current page if storage is unavailable.
  }
}

function readStoredLang(): Lang | null {
  try {
    const saved = localStorage.getItem("app_lang");
    if (saved && isLang(saved)) return saved;
    const cookieMatch = document.cookie.match(/(?:^|;\s*)app_lang=(en|ru|uz)/);
    const cookieLang = cookieMatch?.[1];
    return cookieLang && isLang(cookieLang) ? cookieLang : null;
  } catch {
    return null;
  }
}

export function SettingsProvider({
  initialLang,
  children,
}: {
  initialLang: Lang | null;
  children: ReactNode;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang || "en");
  const [initialized, setInitialized] = useState(initialLang !== null);
  const initializedRef = useRef(initialLang !== null);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((nextLang: Lang) => {
    persistLang(nextLang);
    initializedRef.current = true;
    setLangState(nextLang);
    setInitialized(true);
  }, []);

  const initLang = useCallback(() => {
    if (initializedRef.current) return;
    const nextLang = readStoredLang() || detectBrowserLang();
    persistLang(nextLang);
    initializedRef.current = true;
    setLangState(nextLang);
    setInitialized(true);
  }, []);

  const value = useMemo(
    () => ({ lang, initialized, setLang, initLang }),
    [lang, initialized, setLang, initLang]
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettingsStore(): SettingsState;
export function useSettingsStore<T>(selector: (state: SettingsState) => T): T;
export function useSettingsStore<T>(
  selector?: (state: SettingsState) => T
): SettingsState | T {
  const state = useContext(SettingsContext);
  if (!state) {
    throw new Error("useSettingsStore must be used inside SettingsProvider.");
  }
  return selector ? selector(state) : state;
}
