"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Gamepad2, Globe, Languages, Menu, Moon, Settings, Sun, X } from "lucide-react";
import { useSettingsStore } from "@/lib/settings-store";
import { t } from "@/lib/translations";

export default function Navbar() {
  const { lang, setLang, theme, setTheme } = useSettingsStore();
  const [mounted, setMounted] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const languageRef = useRef<HTMLDivElement>(null);
  const strings = t[lang];

  useEffect(() => {
    setMounted(true);
    const savedTheme = localStorage.getItem("app_theme") as "light" | "dark" | null;
    const savedLang = localStorage.getItem("app_lang") as "uz" | "ru" | null;
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    setTheme(savedTheme || systemTheme);
    if (savedLang) setLang(savedLang);
  }, [setTheme, setLang]);

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!languageRef.current?.contains(event.target as Node)) setLanguageOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLanguageOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  const chooseLanguage = (next: "uz" | "ru") => {
    setLang(next);
    setLanguageOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 h-20 border-b-[3px] border-(--border) bg-(--bg)">
      <div className="site-container h-full flex items-center justify-between gap-3">
        <Link
          href="/"
          aria-label="Top History — bosh sahifa"
          className="flex min-h-11 items-center gap-2"
        >
          <span className="flex h-16 w-14 shrink-0 items-center justify-center rounded-2xl border-[3px] border-(--border) bg-white p-1 overflow-hidden shadow-[3px_3px_0_var(--shadow-color)] transition-transform hover:scale-105">
            <Image
              src="/logo.png"
              alt="Top History logo"
              width={64}
              height={100}
              className="h-full w-auto object-contain"
              priority
            />
          </span>
          <span className="comic-title hidden text-xl text-(--text) xs:block sm:text-2xl">
            Top{" "}
            <span className="text-(--primary)">History</span>
          </span>
        </Link>

        <nav
          className="hidden items-center gap-2 md:flex"
          aria-label={
            lang === "uz" ? "Asosiy menyu" : "Основная навигация"
          }
        >
          <Link
            href="/#subjects"
            className="nav-pill"
            aria-label={strings.nav.test}
          >
            <Gamepad2 size={19} />
            <span>{strings.nav.test}</span>
          </Link>
          <Link
            href="/admin"
            className="nav-pill"
            aria-label={strings.nav.admin}
          >
            <Settings size={19} />
            <span>{strings.nav.admin}</span>
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <div ref={languageRef} className="relative">
            <button
              type="button"
              className="nav-icon"
              aria-label={
                lang === "uz" ? "Tilni tanlash" : "Выбрать язык"
              }
              aria-expanded={languageOpen}
              onClick={() => setLanguageOpen((open) => !open)}
            >
              {lang === "uz" ? (
                <Languages size={22} />
              ) : (
                <Globe size={22} />
              )}
            </button>

            {languageOpen && (
              <div className="absolute right-0 top-13 w-44 border-[3px] border-(--border) rounded-[14px] bg-(--bg-elevated) p-2 shadow-[4px_4px_0_var(--shadow-color)]">
                <button
                  type="button"
                  onClick={() => chooseLanguage("ru")}
                  className="flex min-h-11 w-full items-center justify-between rounded-[10px] px-3 text-sm font-black text-(--text) hover:bg-(--bg-muted)"
                >
                  Русский{" "}
                  {lang === "ru" && <span aria-hidden="true">✓</span>}
                </button>
                <button
                  type="button"
                  onClick={() => chooseLanguage("uz")}
                  className="mt-1 flex min-h-11 w-full items-center justify-between rounded-[10px] px-3 text-sm font-black text-(--text) hover:bg-(--bg-muted)"
                >
                  O&apos;zbekcha{" "}
                  {lang === "uz" && <span aria-hidden="true">✓</span>}
                </button>
              </div>
            )}
          </div>

          {mounted && (
            <button
              type="button"
              className="nav-icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={
                theme === "dark"
                  ? lang === "uz"
                    ? "Yorqin rejim"
                    : "Светлая тема"
                  : lang === "uz"
                  ? "Qorong'i rejim"
                  : "Тёмная тема"
              }
            >
              {theme === "dark" ? <Sun size={22} /> : <Moon size={22} />}
            </button>
          )}

          <button
            type="button"
            className="nav-icon md:hidden"
            aria-label={
              lang === "uz" ? "Menyuni ochish" : "Открыть меню"
            }
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          className="absolute left-0 right-0 top-18 border-b-[3px] border-(--border) bg-(--bg-elevated) p-4 md:hidden"
          aria-label={
            lang === "uz" ? "Mobil menyu" : "Мобильная навигация"
          }
        >
          <div className="site-container grid gap-2 px-0">
            <Link
              href="/#subjects"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-12 items-center gap-3 rounded-xl border-2 border-(--border) px-4 font-black"
            >
              <Gamepad2 size={18} />
              {strings.nav.test}
            </Link>
            <Link
              href="/admin"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-12 items-center gap-3 rounded-xl border-2 border-(--border) px-4 font-black"
            >
              <Settings size={18} />
              {strings.nav.admin}
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
