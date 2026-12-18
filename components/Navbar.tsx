"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Gamepad2, Globe, Languages, Menu, Settings, Trophy, X } from "lucide-react";
import { useSettingsStore } from "@/lib/settings-store";
import { t } from "@/lib/translations";

export default function Navbar() {
  const { lang, setLang } = useSettingsStore();
  const [languageOpen, setLanguageOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const languageRef = useRef<HTMLDivElement>(null);
  const strings = t[lang];

  useEffect(() => {
    const savedLang = localStorage.getItem("app_lang") as "uz" | "ru" | null;
    if (savedLang === "uz" || savedLang === "ru") setLang(savedLang);
  }, [setLang]);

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
    <header className="sticky top-0 z-50 h-18 border-b-[3px] border-(--border) bg-(--bg)">
      <div className="site-container h-full flex items-center justify-between gap-3">
        <Link
          href="/"
          aria-label={lang === "uz" ? "Top History вЂ” bosh sahifa" : "Top History вЂ” РіР»Р°РІРЅР°СЏ"}
          className="flex min-h-11 items-center gap-2"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden">
            <Image src="/brand/logo.svg" alt="" width={44} height={44} className="h-full w-full object-contain" priority />
          </span>
          <span className="comic-title hidden text-lg text-(--text) sm:block sm:text-xl">
            Top History
          </span>
        </Link>

        <nav
          className="hidden items-center gap-2 md:flex"
          aria-label={
            lang === "uz" ? "Asosiy menyu" : "РћСЃРЅРѕРІРЅР°СЏ РЅР°РІРёРіР°С†РёСЏ"
          }
        >
          <Link
            href="/#subjects"
            className="nav-pill"
            aria-label={strings.nav.test}
          >
            <Gamepad2 size={17} />
            <span>{strings.nav.test}</span>
          </Link>
          <Link
            href="/admin"
            className="nav-pill"
            aria-label={strings.nav.admin}
          >
            <Settings size={17} />
            <span>{strings.nav.admin}</span>
          </Link>
          <Link href="/league" className="nav-pill">
            <Trophy size={17} />
            <span>{lang === "uz" ? "Liga" : "Р›РёРіР°"}</span>
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <div ref={languageRef} className="relative">
            <button
              type="button"
              className="nav-icon"
              aria-label={
                lang === "uz" ? "Tilni tanlash" : "Р’С‹Р±СЂР°С‚СЊ СЏР·С‹Рє"
              }
              aria-expanded={languageOpen}
              onClick={() => setLanguageOpen((open) => !open)}
            >
              {lang === "uz" ? (
                <Languages size={20} />
              ) : (
                <Globe size={20} />
              )}
            </button>

            {languageOpen && (
              <div className="absolute right-0 top-13 w-44 border-[3px] border-(--border) rounded-[14px] bg-(--bg-elevated) p-2 shadow-[4px_4px_0_var(--shadow-color)]">
                <button
                  type="button"
                  onClick={() => chooseLanguage("ru")}
                  className="flex min-h-11 w-full items-center justify-between rounded-[10px] px-3 text-sm font-black text-(--text) hover:bg-(--bg-muted)"
                >
                  Р СѓСЃСЃРєРёР№{" "}
                  {lang === "ru" && <span aria-hidden="true">вњ“</span>}
                </button>
                <button
                  type="button"
                  onClick={() => chooseLanguage("uz")}
                  className="mt-1 flex min-h-11 w-full items-center justify-between rounded-[10px] px-3 text-sm font-black text-(--text) hover:bg-(--bg-muted)"
                >
                  O&apos;zbekcha{" "}
                  {lang === "uz" && <span aria-hidden="true">вњ“</span>}
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            className="nav-icon md:hidden"
            aria-label={
              lang === "uz" ? "Menyuni ochish" : "РћС‚РєСЂС‹С‚СЊ РјРµРЅСЋ"
            }
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          className="absolute left-0 right-0 top-18 border-b-[3px] border-(--border) bg-(--bg-elevated) p-4 md:hidden"
          aria-label={
            lang === "uz" ? "Mobil menyu" : "РњРѕР±РёР»СЊРЅР°СЏ РЅР°РІРёРіР°С†РёСЏ"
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
            <Link href="/league" onClick={() => setMenuOpen(false)} className="flex min-h-12 items-center gap-3 rounded-xl border-2 border-(--border) px-4 font-black">
              <Trophy size={18} />
              {lang === "uz" ? "Liga" : "Р›РёРіР°"}
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
