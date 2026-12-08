"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";

function WheelGenericIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" />
    </svg>
  );
}

function SplitScreenGenericIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M12 4v16" />
    </svg>
  );
}

function DevicesGenericIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
      <rect x="2" y="5" width="14" height="10" rx="2" />
      <rect x="14" y="10" width="8" height="11" rx="2" fill="var(--bg-elevated)" />
    </svg>
  );
}

export default function LeagueHubPage() {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);

  const modes = [
    {
      href: "/league/ruchnoy",
      title: dict.league.modes.ruchnoyTitle,
      badge: dict.league.modes.ruchnoyBadge,
      desc: dict.league.modes.ruchnoyDesc,
      icon: <WheelGenericIcon />,
    },
    {
      href: "/league/free",
      title: dict.league.modes.freeTitle,
      badge: dict.league.modes.freeBadge,
      desc: dict.league.modes.freeDesc,
      icon: <SplitScreenGenericIcon />,
    },
    {
      href: "/league/pro",
      title: dict.league.modes.proTitle,
      badge: dict.league.modes.proBadge,
      desc: dict.league.modes.proDesc,
      icon: <DevicesGenericIcon />,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />

      <main className="section-space flex-1">
        <div className="site-container max-w-5xl">
          <div className="mb-6">
            <Link href="/" className="btn-ghost min-h-11 px-4 text-xs">
              <ArrowLeft size={14} />
              <span>{dict.quiz.home}</span>
            </Link>
          </div>

          <div className="text-center mb-10">
            <h1 className="text-3xl sm:text-4xl font-black text-(--text)">
              {dict.league.title}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-(--text-muted)">
              {dict.league.subtitle}
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {modes.map((m) => (
              <Link
                key={m.href}
                href={m.href}
                className="brutal-card brutal-card-interactive p-6 flex flex-col justify-between gap-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex h-13 w-13 items-center justify-center rounded-2xl border-[2.5px] border-(--border) bg-(--accent) text-[#111111]">
                      {m.icon}
                    </div>
                    <span className="rounded-full border-2 border-(--border) bg-(--bg-muted) px-3 py-1 text-xs font-black text-(--text)">
                      {m.badge}
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-(--text)">{m.title}</h2>
                  <p className="mt-2 text-sm text-(--text-muted)">{m.desc}</p>
                </div>

                <span className="btn-primary w-full min-h-11 text-sm">
                  <span>{dict.league.openMode}</span>
                  <ArrowRight size={16} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
