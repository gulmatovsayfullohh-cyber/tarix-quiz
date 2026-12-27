"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Trophy, Zap, Gamepad2 } from "lucide-react";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";
import {
  HeroMockupLeftSvg,
  HeroMockupRightSvg,
} from "./Illustrations";
import dynamic from "next/dynamic";
import { AUTH_ENABLED } from "@/lib/feature-flags";

const LEAGUE_PREVIEWS = [
  { name: "Kahoot", images: ["/assets/kahoot-reference.webp", "/assets/kahoot-library-reference.webp"] },
  { name: "Blooket", images: ["/assets/blooket-reference.webp", "/assets/blooket-phone-reference.webp"] },
  { name: "Gimkit", images: ["/assets/gimkit-reference.webp", "/assets/gimkit-modes-reference.webp"] },
  { name: "Bamboozle · ro‘yxatdan o‘tishsiz", images: ["/assets/bamboozle-reference.webp"] },
];

const AuthContinueModal = dynamic(() => import("./ContinueModal"), {
  ssr: false,
});

export default function LandingClient() {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const [continueOpen, setContinueOpen] = useState(false);

  return (
    <>
      {/* 1. HERO (Gimkit-inspired centered card + tilted mockups) */}
      <section className="section-space border-b-[3px] border-(--border) bg-(--bg)">
        <div className="site-container">
          <div className="relative mx-auto flex max-w-5xl items-center justify-center">
            {/* Left Tilted Mockup */}
            <div className="hidden lg:block -mr-8 z-0 select-none">
              <HeroMockupLeftSvg />
            </div>

            {/* Center Hero Card */}
            <div className="brutal-card relative z-10 w-full max-w-xl p-8 sm:p-12 text-center animate-fade-in">
              <h1 className="text-[clamp(2.5rem,6vw,4rem)] font-black tracking-tight text-(--text)">
                {dict.hero.headline}
              </h1>

              <p className="mt-5 text-base sm:text-lg font-extrabold text-(--text)">
                {dict.hero.greeting}
              </p>

              <p className="mt-3 text-sm sm:text-base leading-relaxed text-(--text-muted)">
                {dict.hero.body}
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                {AUTH_ENABLED ? (
                  <button
                    type="button"
                    onClick={() => setContinueOpen(true)}
                    className="btn-primary px-8 text-base"
                  >
                    <span>{dict.hero.continueBtn}</span>
                    <ArrowRight size={18} />
                  </button>
                ) : (
                  <Link href="/grades" className="btn-primary px-8 text-base">
                    <span>{dict.hero.continueBtn}</span>
                    <ArrowRight size={18} />
                  </Link>
                )}
              </div>
            </div>

            {/* Right Tilted Mockup */}
            <div className="hidden lg:block -ml-8 z-0 select-none">
              <HeroMockupRightSvg />
            </div>
          </div>
        </div>
      </section>

      {/* 2. SOLO QUIZ SECTION (id="quiz") */}
      <section
        id="quiz"
        className="section-space border-b-[3px] border-(--border) bg-(--bg-muted) scroll-mt-20"
      >
        <div className="site-container grid items-center gap-10 md:grid-cols-2">
          <div className="space-y-4 text-center md:text-left">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-(--border) bg-(--accent) px-3.5 py-1 text-xs font-black uppercase tracking-wider text-white">
              <Gamepad2 size={14} />
              {dict.nav.quiz}
            </span>
            <h2 className="text-[clamp(1.85rem,4vw,2.75rem)] font-black text-(--text)">
              {dict.sections.soloTitle}
            </h2>
            <p className="text-base sm:text-lg text-(--text-muted) max-w-md mx-auto md:mx-0">
              {dict.sections.soloDesc}
            </p>
            <div className="pt-2">
              <Link href="/grades" className="btn-primary">
                <span>{dict.sections.soloBtn}</span>
                <ArrowRight size={18} />
              </Link>
            </div>
          </div>

          <div className="flex items-center justify-center">
            <Image src="/assets/solo-question-reference.webp" alt="Solo test savoliga javob berish namunasi" width={384} height={768} className="h-[25rem] w-auto rounded-3xl border-2 border-(--border) object-contain shadow-(--brutal-shadow) sm:h-[31rem]" />
          </div>
        </div>
      </section>

      {/* 3. LEAGUES SECTION (id="league") */}
      <section
        id="league"
        className="section-space border-b-[3px] border-(--border) bg-(--bg) scroll-mt-20"
      >
        <div className="site-container grid items-center gap-10 md:grid-cols-2">
          <div className="order-2 grid grid-cols-2 gap-3 md:order-1">
            {LEAGUE_PREVIEWS.map((preview) => (
              <div key={preview.name} className="brutal-card overflow-hidden p-2">
                <div className={`grid gap-1.5 ${preview.images.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
                  {preview.images.map((image) => <Image key={image} src={image} alt={`${preview.name} o‘yini`} width={480} height={280} className="h-28 w-full rounded-xl object-cover sm:h-36" />)}
                </div>
                <p className="px-1 pt-2 text-center text-xs font-black sm:text-sm">{preview.name}</p>
              </div>
            ))}
            <figure className="brutal-card col-span-2 overflow-hidden p-2">
              <Image src="/assets/registan-landing.jpg" alt="Samarqanddagi Registon maydoni" width={1280} height={570} className="h-32 w-full rounded-xl object-cover sm:h-44" />
              <figcaption className="px-1 pt-2 text-center text-xs font-black sm:text-sm">O‘zbekiston tarixidan — Samarqand Registoni</figcaption>
            </figure>
          </div>

          <div className="order-1 md:order-2 space-y-4 text-center md:text-left">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-(--border) bg-(--bg-muted) px-3.5 py-1 text-xs font-black uppercase tracking-wider text-(--text)">
              <Trophy size={14} className="text-(--accent)" />
              {dict.nav.league}
            </span>
            <h2 className="text-[clamp(1.85rem,4vw,2.75rem)] font-black text-(--text)">
              {dict.sections.leagueTitle}
            </h2>
            <p className="text-base sm:text-lg text-(--text-muted) max-w-md mx-auto md:mx-0">
              {dict.sections.leagueDesc}
            </p>
            <div className="pt-2">
              <Link href="/league" className="btn-primary">
                <span>{dict.sections.leagueBtn}</span>
                <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. EARN SECTION */}
      <section className="section-space border-b-[3px] border-(--border) bg-(--bg-muted)">
        <div className="site-container grid items-center gap-10 md:grid-cols-2">
          <div className="space-y-4 text-center md:text-left">
            <h2 className="text-[clamp(1.85rem,4vw,2.75rem)] font-black text-(--text)">
              {dict.sections.earnTitle}
            </h2>
            <p className="text-base sm:text-lg text-(--text-muted) max-w-md mx-auto md:mx-0">
              {dict.sections.earnDesc}
            </p>
          </div>

          <div className="flex justify-center md:justify-end">
            <Image src="/assets/solo-reward-reference.webp" alt="To‘g‘ri javob uchun bir dollar mukofot, do‘kon va davom etish" width={384} height={768} className="h-[25rem] w-auto rounded-3xl border-2 border-(--border) object-contain shadow-(--brutal-shadow) sm:h-[31rem]" />
          </div>
        </div>
      </section>

      {/* 5. ROYAL PURPLE CTA SECTION (restyled old yellow section) */}
      <section className="section-space text-center bg-(--block)">
        <div className="site-container">
          <h2 className="text-[clamp(1.85rem,4vw,2.75rem)] font-black text-(--line)">
            {dict.sections.ctaTitle}
          </h2>
          <p className="mx-auto mt-3 max-w-[56ch] text-base sm:text-lg font-bold text-(--line)">
            {dict.sections.ctaDesc}
          </p>
          <div className="mt-7">
            <Link
              href="/grades"
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border-2 border-(--line) bg-(--start) px-8 text-base font-black text-(--line) shadow-[4px_4px_0_var(--line)]"
            >
              <Zap size={18} />
              <span>{dict.sections.ctaBtn}</span>
            </Link>
          </div>
        </div>
      </section>

      {AUTH_ENABLED && (
        <AuthContinueModal
          open={continueOpen}
          onClose={() => setContinueOpen(false)}
        />
      )}
    </>
  );
}
