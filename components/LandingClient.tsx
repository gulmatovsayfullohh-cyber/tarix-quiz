"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Trophy, Zap, Gamepad2 } from "lucide-react";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";
import dynamic from "next/dynamic";
import { AUTH_ENABLED } from "@/lib/feature-flags";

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
            <div className="relative z-0 -mr-16 hidden h-72 w-56 shrink-0 -translate-y-3 select-none lg:block">
              <div className="absolute left-0 top-5 z-0 h-32 w-56 -rotate-6 overflow-hidden rounded-2xl border-4 border-(--border) bg-(--bg) shadow-[5px_5px_0_var(--shadow-color)]">
                <Image src="/assets/gimkit-reference.webp" alt="Gimkit o‘yin kutish xonasi" width={480} height={280} sizes="224px" quality={100} className="h-full w-full object-cover" />
              </div>
              <div className="absolute left-7 top-28 z-10 h-28 w-48 -rotate-3 overflow-hidden rounded-2xl border-4 border-(--border) bg-(--bg) shadow-[5px_5px_0_var(--shadow-color)]">
                <Image src="/assets/kahoot-reference.webp" alt="Kahoot o‘yinidan namuna" width={480} height={280} sizes="192px" quality={100} className="h-full w-full object-cover" />
              </div>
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

            <div className="relative z-0 -ml-16 hidden h-72 w-56 shrink-0 -translate-y-3 select-none lg:block">
              <div className="absolute right-0 top-5 z-0 h-32 w-56 rotate-6 overflow-hidden rounded-2xl border-4 border-(--border) bg-(--bg) shadow-[5px_5px_0_var(--shadow-color)]">
                <Image src="/assets/blooket-reference.webp" alt="Blooket savol o‘yinlari ro‘yxati" width={480} height={280} sizes="224px" quality={100} className="h-full w-full object-cover" />
              </div>
              <div className="absolute right-7 top-28 z-10 h-28 w-48 rotate-3 overflow-hidden rounded-2xl border-4 border-(--border) bg-(--bg) shadow-[5px_5px_0_var(--shadow-color)]">
                <Image src="/assets/gimkit-modes-reference.webp" alt="Gimkit o‘yin rejimlaridan namuna" width={480} height={280} sizes="192px" quality={100} className="h-full w-full object-cover" />
              </div>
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

          <div className="flex animate-fade-in items-center justify-center md:translate-x-5 lg:translate-x-8">
            <Image src="/assets/solo-question-reference.webp" alt="Solo test savoliga javob berish namunasi" width={384} height={768} sizes="(max-width: 639px) 200px, 248px" quality={100} className="h-[25rem] w-auto rounded-3xl border-2 border-(--border) object-contain shadow-(--brutal-shadow) sm:h-[31rem]" />
          </div>
        </div>
      </section>

      {/* 3. LEAGUES SECTION (id="league") */}
      <section
        id="league"
        className="section-space border-b-[3px] border-(--border) bg-(--bg) scroll-mt-20"
      >
        <div className="site-container grid items-center gap-10 md:grid-cols-2">
          <div className="order-2 hidden animate-fade-in items-center justify-center md:order-1 md:flex">
            <Image src="/assets/league-crown.webp" alt="Liga va jamoalar tuzilishi" width={480} height={600} sizes="(max-width: 1023px) 240px, 300px" quality={100} className="h-72 w-60 rounded-3xl border-2 border-(--border) object-cover shadow-(--brutal-shadow) lg:h-[25rem] lg:w-80" />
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

          <div className="flex animate-fade-in justify-center md:justify-end">
            <Image src="/assets/solo-reward-reference.webp" alt="To‘g‘ri javob uchun bir dollar mukofot, do‘kon va davom etish" width={384} height={768} sizes="(max-width: 639px) 200px, 248px" quality={100} className="h-[25rem] w-auto rounded-3xl border-2 border-(--border) object-contain shadow-(--brutal-shadow) sm:h-[31rem]" />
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
