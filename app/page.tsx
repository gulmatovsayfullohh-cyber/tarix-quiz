"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import {
  BookOpen,
  Globe2,
  Zap,
  Gamepad2,
  Sparkles,
  ArrowRight,
  Timer,
  CheckCircle2,
  Trophy,
  Award,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import { useSettingsStore } from "@/lib/settings-store";
import { fetchQuestions, getFanlar, getSavollarSoni, getMavzular } from "@/lib/questions";
import type { Question } from "@/types";

export default function HomePage() {
  const { lang } = useSettingsStore();
  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const fanlar = [...new Set([...getFanlar(), ...allQuestions.map((question) => question.fan)])];
  const uz = lang === "uz";

  useEffect(() => {
    let active = true;
    fetchQuestions().then((questions) => {
      if (active) setAllQuestions(questions);
    });
    return () => { active = false; };
  }, []);

  const topicCount = (fan: string) => new Set([
    ...getMavzular(fan),
    ...allQuestions.filter((question) => question.fan === fan).map((question) => question.mavzu),
  ]).size;
  const questionCount = (fan: string) => {
    const count = allQuestions.filter((question) => question.fan === fan).length;
    return allQuestions.length ? count : getSavollarSoni(fan);
  };

  const subjectText = (fan: string) => {
    if (fan.includes("O'zbekiston")) {
      return uz
        ? "Davlatlar, sulolalar, janglar va tarixiy shaxslar."
        : "Р“РѕСЃСѓРґР°СЂСЃС‚РІР°, РґРёРЅР°СЃС‚РёРё, СЃСЂР°Р¶РµРЅРёСЏ Рё РёСЃС‚РѕСЂРёС‡РµСЃРєРёРµ Р»РёС‡РЅРѕСЃС‚Рё.";
    }
    return uz
      ? "Jahon voqealari, inqiloblar, urushlar va madaniyat."
      : "РњРёСЂРѕРІС‹Рµ СЃРѕР±С‹С‚РёСЏ, СЂРµРІРѕР»СЋС†РёРё, РІРѕР№РЅС‹ Рё РєСѓР»СЊС‚СѓСЂР°.";
  };

  const featureItems = uz
    ? [
        [BookOpen, "ABCD testlari", "Har bir savolda toвЂrt aniq variant va tez javob."],
        [Timer, "Jonli vaqt", "Test boshlanishidan tugashigacha avtomatik sekundamer."],
        [Award, "Aniq natija", "ToвЂgвЂri javoblar, xatolar va umumiy foizni koвЂring."],
        [Globe2, "Ikki til", "Platformani oвЂzbek yoki rus tilida ishlating."],
      ]
    : [
        [BookOpen, "РўРµСЃС‚С‹ ABCD", "Р§РµС‚С‹СЂРµ С‡С‘С‚РєРёС… РІР°СЂРёР°РЅС‚Р° Рё Р±С‹СЃС‚СЂС‹Р№ РІС‹Р±РѕСЂ РѕС‚РІРµС‚Р°."],
        [Timer, "Р–РёРІРѕРµ РІСЂРµРјСЏ", "РђРІС‚РѕРјР°С‚РёС‡РµСЃРєРёР№ С‚Р°Р№РјРµСЂ РѕС‚ РЅР°С‡Р°Р»Р° РґРѕ РєРѕРЅС†Р° С‚РµСЃС‚Р°."],
        [Award, "РўРѕС‡РЅС‹Р№ СЂРµР·СѓР»СЊС‚Р°С‚", "РЎРјРѕС‚СЂРёС‚Рµ РїСЂР°РІРёР»СЊРЅС‹Рµ РѕС‚РІРµС‚С‹, РѕС€РёР±РєРё Рё РѕР±С‰РёР№ РїСЂРѕС†РµРЅС‚."],
        [Globe2, "Р”РІР° СЏР·С‹РєР°", "РСЃРїРѕР»СЊР·СѓР№С‚Рµ РїР»Р°С‚С„РѕСЂРјСѓ РЅР° СѓР·Р±РµРєСЃРєРѕРј РёР»Рё СЂСѓСЃСЃРєРѕРј."],
      ];

  return (
    <div className="min-h-screen overflow-x-hidden bg-(--bg) text-(--text)">
      <Navbar />

      <main>
        <section className="comic-hero border-b-[3px] border-(--border) py-12 sm:py-16 lg:py-20">
          <div className="site-container grid items-center gap-12 lg:grid-cols-[1.08fr_.92fr] lg:gap-12">
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
              <span className="comic-badge mb-5 bg-(--rhombus)">
                <Sparkles size={15} />
                {uz ? "8-sinf uchun interaktiv tarix" : "РРЅС‚РµСЂР°РєС‚РёРІРЅР°СЏ РёСЃС‚РѕСЂРёСЏ РґР»СЏ 8-РіРѕ РєР»Р°СЃСЃР°"}
              </span>

              <h1 className="max-w-180 text-[clamp(2.25rem,6vw,4.25rem)] leading-[1.1] tracking-[-0.02em] text-(--text)">
                {uz ? "Tarixni " : "РР·СѓС‡Р°Р№С‚Рµ "}
                <span className="text-(--comic-purple)">{uz ? "qiziqarli oвЂrganing" : "РёСЃС‚РѕСЂРёСЋ Р»РµРіРєРѕ"}</span>
              </h1>

              <p className="mt-6 max-w-[60ch] text-base leading-[1.6] text-(--text-muted) sm:text-lg">
                {uz
                  ? "Mavzular, testlar, vaqt va natijalarni bir joyda boshqaradigan zamonaviy oвЂquv platformasi."
                  : "РЎРѕРІСЂРµРјРµРЅРЅР°СЏ СѓС‡РµР±РЅР°СЏ РїР»Р°С‚С„РѕСЂРјР° РґР»СЏ С‚РµРј, С‚РµСЃС‚РѕРІ, РІСЂРµРјРµРЅРё Рё СЂРµР·СѓР»СЊС‚Р°С‚РѕРІ РІ РѕРґРЅРѕРј РјРµСЃС‚Рµ."}
              </p>

              <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                <Link href="#subjects">
                  <button className="comic-button flex h-13 w-full items-center justify-center gap-2 px-7 sm:w-auto" type="button">
                    <Gamepad2 size={20} />{uz ? "Testni boshlash" : "РќР°С‡Р°С‚СЊ С‚РµСЃС‚"}<ArrowRight size={18} />
                  </button>
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                {[
                  [CheckCircle2, uz ? "ABCD variantlari" : "Р’Р°СЂРёР°РЅС‚С‹ ABCD"],
                  [Timer, uz ? "Jonli timer" : "Р–РёРІРѕР№ С‚Р°Р№РјРµСЂ"],
                  [Trophy, uz ? "ToвЂliq natija" : "РџРѕР»РЅС‹Р№ СЂРµР·СѓР»СЊС‚Р°С‚"],
                ].map(([Icon, label]) => {
                  const BadgeIcon = Icon as typeof CheckCircle2;
                  return <span key={String(label)} className="comic-badge"><BadgeIcon size={16} />{String(label)}</span>;
                })}
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .35, delay: .08 }} className="w-full max-w-130 justify-self-center lg:justify-self-end">
              <div className="comic-panel rotate-[0.4deg] bg-[#111827] p-6 text-white">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[.16em] text-(--comic-teal)">Top History</p>
                    <p className="mt-1 text-sm font-black">{uz ? "Amir Temur davri" : "Р­РїРѕС…Р° РђРјРёСЂР° РўРµРјСѓСЂР°"}</p>
                  </div>
                  <span className="flex shrink-0 items-center gap-2 rounded-full border-2 border-white bg-white/10 px-3 py-2 text-sm font-black"><Timer size={16} />00:42</span>
                </div>

                <div className="mt-5 rounded-xl border-2 border-white/70 bg-white/10 p-4 text-center text-base font-black leading-6">
                  {uz ? "Amir Temur 1370-yilda qaysi shaharni poytaxt qilgan?" : "РљР°РєРѕР№ РіРѕСЂРѕРґ РђРјРёСЂ РўРµРјСѓСЂ СЃРґРµР»Р°Р» СЃС‚РѕР»РёС†РµР№ РІ 1370 РіРѕРґСѓ?"}
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    ["A", uz ? "Koshon" : "Кашан", "var(--rhombus)"],
                    ["B", uz ? "Andijon" : "Андижан", "var(--block)"],
                    ["C", uz ? "Samarqand" : "Самарканд", "var(--start)"],
                    ["D", uz ? "Buxoro" : "Бухара", "var(--block)"],
                  ].map(([letter, answer, color]) => (
                  <div key={letter} className="flex min-h-14 items-center gap-3 rounded-xl border-2 border-white px-3 py-2 text-sm font-black" style={{ backgroundColor: String(color), color: letter === "B" ? "#fff" : "#111" }}>
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-white text-xs">{letter}</span>
                      <span>{answer}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="text-xs font-black">5 / 10</span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full border-2 border-white bg-white/20"><div className="h-full w-1/2 bg-(--comic-yellow)" /></div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        <section className="section-space border-b-[3px] border-(--border) bg-(--bg-elevated)">
          <div className="site-container">
            <div className="mx-auto max-w-[60ch] text-center">
              <h2 className="comic-title text-[clamp(1.75rem,4vw,2.75rem)] leading-[1.2]">{uz ? "OвЂquvni oddiy va natijali qiling" : "РЎРґРµР»Р°Р№С‚Рµ РѕР±СѓС‡РµРЅРёРµ РїСЂРѕСЃС‚С‹Рј Рё СЌС„С„РµРєС‚РёРІРЅС‹Рј"}</h2>
              <p className="mt-3 text-base leading-[1.6] text-slate-600">{uz ? "ToвЂliq quiz tajribasi va tushunarli natijalar bir joyda." : "РџРѕР»РЅС‹Р№ РѕРїС‹С‚ С‚РµСЃС‚РёСЂРѕРІР°РЅРёСЏ Рё РїРѕРЅСЏС‚РЅС‹Рµ СЂРµР·СѓР»СЊС‚Р°С‚С‹ РІ РѕРґРЅРѕРј РјРµСЃС‚Рµ."}</p>
            </div>

            <div className="mt-10 grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featureItems.map(([Icon, title, text]) => {
                const FeatureIcon = Icon as typeof BookOpen;
                return (
                  <motion.article key={String(title)} whileInView={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 10 }} viewport={{ once: true }} className="comic-panel flex min-h-55 flex-col p-6">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border-[3px] border-(--border) bg-(--comic-teal) text-(--accent-contrast) shadow-[3px_3px_0_var(--shadow-color)]">
                      <FeatureIcon size={24} strokeWidth={2.5} />
                    </div>
                    <h3 className="text-lg font-normal">{String(title)}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{String(text)}</p>
                  </motion.article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="subjects" className="section-space border-b-[3px] border-(--border) bg-(--bg) scroll-mt-20">
          <div className="site-container">
            <div className="mx-auto max-w-[60ch] text-center">
              <span className="comic-badge mb-4 bg-(--comic-yellow) text-[#111]">8-sinf</span>
              <h2 className="comic-title text-[clamp(1.75rem,4vw,2.75rem)] leading-[1.2]">{uz ? "Fanni tanlang" : "Р’С‹Р±РµСЂРёС‚Рµ РїСЂРµРґРјРµС‚"}</h2>
              <p className="mt-3 text-base leading-[1.6] text-slate-600">{uz ? "Tarix yoвЂnalishini tanlab, mavzu boвЂyicha testni boshlang." : "Р’С‹Р±РµСЂРёС‚Рµ РЅР°РїСЂР°РІР»РµРЅРёРµ РёСЃС‚РѕСЂРёРё Рё РЅР°С‡РЅРёС‚Рµ С‚РµСЃС‚ РїРѕ С‚РµРјРµ."}</p>
            </div>

            <div className="mx-auto mt-10 grid max-w-225 gap-6 md:grid-cols-2">
              {fanlar.map((fan) => (
                <article key={fan} className="comic-panel relative flex min-h-70 flex-col p-6">
                  <span className="absolute right-4 top-4 comic-badge bg-(--comic-yellow) text-[#111]">
                    {topicCount(fan)} {uz ? "ta mavzu" : "С‚РµРј"}
                  </span>
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border-[3px] border-(--border) bg-(--comic-purple) text-(--primary-contrast) shadow-[3px_3px_0_var(--shadow-color)]">
                    {fan.includes("O'zbekiston") ? <BookOpen size={24} /> : <Globe2 size={24} />}
                  </div>
                  <h3 className="mt-4 text-2xl">{fan}</h3>
                  <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">{subjectText(fan)}</p>
                  <div className="mt-4 flex items-center justify-between gap-3 border-t-2 border-(--border) pt-4">
                    <span className="text-sm font-black">{questionCount(fan)} {uz ? "ta savol" : "РІРѕРїСЂРѕСЃРѕРІ"}</span>
                    <Link href={`/${encodeURIComponent(fan)}`}><button className="comic-button flex h-13 items-center gap-2 px-5 text-sm" type="button">{uz ? "Boshlash" : "РќР°С‡Р°С‚СЊ"}<ArrowRight size={17} /></button></Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="comic-cta section-space text-center">
          <div className="site-container">
            <h2 className="comic-title text-[clamp(1.75rem,4vw,2.75rem)] leading-[1.2] text-[#111]">{uz ? "Bilimingizni sinab koвЂring" : "РџСЂРѕРІРµСЂСЊС‚Рµ СЃРІРѕРё Р·РЅР°РЅРёСЏ"}</h2>
            <p className="mx-auto mt-3 max-w-[60ch] text-base leading-[1.6] text-[#111]">{uz ? "Testni boshlang, natijangizni oвЂling va xatolar ustida ishlang." : "РќР°С‡РЅРёС‚Рµ С‚РµСЃС‚, РїРѕР»СѓС‡РёС‚Рµ СЂРµР·СѓР»СЊС‚Р°С‚ Рё РїСЂРѕР°РЅР°Р»РёР·РёСЂСѓР№С‚Рµ РѕС€РёР±РєРё."}</p>
            <Link href="#subjects"><button className="mt-8 h-14 rounded-[14px] border-[3px] border-[#111] bg-white px-9 text-base font-black text-[#111] shadow-[5px_5px_0_#111] transition-transform hover:translate-x-0.5 hover:translate-y-0.5" type="button"><Zap size={18} className="mr-2 inline" />{uz ? "Testni boshlash" : "РќР°С‡Р°С‚СЊ С‚РµСЃС‚"}</button></Link>
          </div>
        </section>
      </main>

      <footer className="bg-(--comic-cream) px-4 py-10 text-center">
        <div className="site-container flex flex-col items-center gap-4">
        <div className="comic-title flex items-center gap-2 text-lg text-(--text)">Top History</div>
          <nav className="flex flex-wrap justify-center gap-6 text-sm font-black"><Link href="#subjects">{uz ? "Test" : "РўРµСЃС‚"}</Link><Link href="/admin">{uz ? "Admin panel" : "РђРґРјРёРЅ РџР°РЅРµР»СЊ"}</Link></nav>
        <p className="text-xs text-(--text-muted)">В© 2026 Top History. {uz ? "Barcha huquqlar himoyalangan." : "Р’СЃРµ РїСЂР°РІР° Р·Р°С‰РёС‰РµРЅС‹."}</p>
        </div>
      </footer>
    </div>
  );
}