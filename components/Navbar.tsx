"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Gamepad2, Globe, Menu, Trophy, X } from "lucide-react";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";
import type { Lang } from "@/types";
import { AUTH_ENABLED } from "@/lib/feature-flags";

export default function Navbar() {
  const { lang, setLang } = useSettingsStore();
  const dict = getDict(lang);
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [continueMenuOpen, setContinueMenuOpen] = useState(false);
  const [sessionLabel, setSessionLabel] = useState<string | null>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const continueRef = useRef<HTMLDivElement>(null);

  const loadSession = useCallback(() => {
    if (!AUTH_ENABLED) return;
    fetch("/api/auth/telegram")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.session?.type === "telegram") {
          setSessionLabel(data.session.firstName || data.session.username || dict.nav.tgBadge);
        } else if (data?.session?.type === "guest") {
          setSessionLabel(dict.nav.guestBadge);
        } else {
          setSessionLabel(null);
        }
      })
      .catch(() => {});
  }, [dict.nav.guestBadge, dict.nav.tgBadge]);

  useEffect(() => {
    loadSession();
    const handleClickOutside = (e: MouseEvent) => {
      if (!langRef.current?.contains(e.target as Node)) setLangOpen(false);
      if (!continueRef.current?.contains(e.target as Node)) setContinueMenuOpen(false);
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLangOpen(false);
        setContinueMenuOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [loadSession]);

  const pickLang = (next: Lang) => {
    setLang(next);
    setLangOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 h-20 border-b-[3px] border-(--border) bg-(--bg)">
        <div className="site-container h-full flex items-center justify-between gap-3">
          {/* Left: Logo */}
          <Link
            href={`/${lang}`}
            aria-label="Top History"
            className="flex min-h-11 items-center gap-2.5 shrink-0"
          >
            <span className="flex h-14 w-11 shrink-0 items-center justify-center overflow-hidden">
              <Image
                src="/brand/logo.svg"
                alt="Top History logo"
                width={44}
                height={44}
                className="h-11 w-11 object-contain"
                priority
              />
            </span>
            <span className="hidden text-xl font-black text-(--line) sm:inline-block">
              Top History
            </span>
          </Link>

          {/* Center: Quiz & League */}
          <nav
            className="hidden md:flex items-center gap-2.5"
            aria-label="Primary navigation"
          >
            <Link href={`/${lang}#quiz`} className="nav-pill">
              {dict.nav.quiz}
            </Link>
            <Link href={`/${lang}#league`} className="nav-pill">
              {dict.nav.league}
            </Link>
          </nav>

          {/* Right: Language Pill + Continue */}
          <div className="flex items-center gap-2">
            <div ref={langRef} className="relative">
              <button
                type="button"
                onClick={() => setLangOpen((o) => !o)}
                aria-expanded={langOpen}
                aria-label="Select language"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-(--border) bg-(--block) px-3.5 text-sm font-black text-(--line) shadow-[2px_2px_0_var(--shadow-color)]"
              >
                <Globe size={17} />
                <span>{lang.toUpperCase()}</span>
              </button>

              {langOpen && (
                <div className="absolute right-0 top-13 w-44 rounded-2xl border-[3px] border-(--border) bg-(--bg-elevated) p-2 shadow-[4px_4px_0_var(--shadow-color)] animate-fade-in">
                  {[
                    { code: "en" as const, label: "English" },
                    { code: "ru" as const, label: "Русский" },
                    { code: "uz" as const, label: "O'zbekcha" },
                  ].map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => pickLang(item.code)}
                      className="flex min-h-11 w-full items-center justify-between rounded-xl px-3 text-sm font-extrabold text-(--text) hover:bg-(--bg-muted)"
                    >
                      <span>{item.label}</span>
                      <span className="text-xs font-black text-(--accent)">
                        {lang === item.code ? "✓" : item.code.toUpperCase()}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div ref={continueRef} className="relative">
              <button
                type="button"
                onClick={() => setContinueMenuOpen((open) => !open)}
                aria-expanded={continueMenuOpen}
                aria-controls="continue-destinations"
                className="btn-primary min-h-11 gap-1.5 px-4 sm:px-5 text-sm"
              >
                <span>{sessionLabel || dict.nav.continueBtn}</span>
                <ChevronDown size={16} className={`transition-transform ${continueMenuOpen ? "rotate-180" : ""}`} />
              </button>
              {continueMenuOpen && (
                <div id="continue-destinations" className="absolute right-0 top-[calc(100%+10px)] z-50 w-48 rounded-2xl border-[3px] border-(--border) bg-(--bg-elevated) p-2 shadow-[4px_4px_0_var(--shadow-color)] animate-fade-in">
                  <Link
                    href="/grades"
                    onClick={() => setContinueMenuOpen(false)}
                    className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-extrabold text-(--text) hover:bg-(--bg-muted)"
                  >
                    <Gamepad2 size={17} className="text-(--accent)" />
                    {dict.nav.soloTest}
                  </Link>
                  <Link
                    href="/league"
                    onClick={() => setContinueMenuOpen(false)}
                    className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-extrabold text-(--text) hover:bg-(--bg-muted)"
                  >
                    <Trophy size={17} className="text-(--accent)" />
                    {dict.nav.leagueOption}
                  </Link>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
              className="flex h-11 w-11 items-center justify-center rounded-xl border-[2.5px] border-(--border) bg-(--bg-elevated) text-(--text) md:hidden"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            className="border-b-[3px] border-(--border) bg-(--bg-elevated) p-4 md:hidden animate-fade-in"
            aria-label="Mobile navigation"
          >
            <div className="site-container grid gap-2 px-0">
              <Link
                href={`/${lang}#quiz`}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded-xl border-2 border-(--border) px-4 font-extrabold text-(--text)"
              >
                {dict.nav.quiz}
              </Link>
              <Link
                href={`/${lang}#league`}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded-xl border-2 border-(--border) px-4 font-extrabold text-(--text)"
              >
                {dict.nav.league}
              </Link>
            </div>
          </nav>
        )}
      </header>

    </>
  );
}
