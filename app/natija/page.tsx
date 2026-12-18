"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Trophy,
  XCircle,
  CheckCircle2,
  RotateCcw,
  Layers,
  Home,
  Timer,
  Sparkles,
} from "lucide-react";
import { useQuizStore } from "@/lib/quiz-store";
import { useSettingsStore } from "@/lib/settings-store";
import { t } from "@/lib/translations";
import { getSavollar } from "@/lib/questions";
import Navbar from "@/components/Navbar";

function formatDuration(totalSeconds: number, lang: "uz" | "ru"): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (lang === "uz") {
    if (mins > 0) return `${mins} daqiqa ${secs} soniya`;
    return `${secs} soniya`;
  } else {
    if (mins > 0) return `${mins} Р СР С‘Р Р… ${secs} РЎРѓР ВµР С”`;
    return `${secs} РЎРѓР ВµР С”`;
  }
}

export default function NatijaPage() {
  const router = useRouter();
  const { lang } = useSettingsStore();
  const strings = t[lang];

  const {
    fan,
    mavzu,
    score,
    wrong,
    totalCount,
    elapsedSeconds,
    startQuiz,
  } = useQuizStore();

  // Natijani Supabase'ga saqlash
  useEffect(() => {
    if (!fan || !mavzu || !totalCount) return;
    fetch("/api/results", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        fan,
        mavzu,
        score,
        total: totalCount,
        time_spent: elapsedSeconds,
      }),
    }).catch(() => {});
  }, [fan, mavzu, score, totalCount, elapsedSeconds]);

  useEffect(() => {
    if (!fan) router.push("/");
  }, [fan, router]);

  if (!fan || !mavzu) return null;

  const pct = totalCount > 0 ? Math.round((score / totalCount) * 100) : 0;
  const correctCount = score;
  const wrongCount = Math.max(0, totalCount - score);

  const handleAgain = () => {
    const questions = getSavollar(fan, mavzu);
    startQuiz(questions, totalCount);
    router.push("/quiz");
  };

  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />

      <main className="section-space flex-1">
        <div className="site-container max-w-3xl">
          {/* Navigation back */}
          <div className="mb-6 flex items-center justify-between">
            <Link href="/">
              <button className="btn-ghost text-xs">
                <Home size={14} /> {strings.quiz.home}
              </button>
            </Link>
            <span className="text-xs font-bold text-violet-600 bg-violet-500/10 px-3 py-1 rounded-full">
              {fan} РІР‚Сћ {mavzu}
            </span>
          </div>

          {/* Hero Score Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="liquid-border p-6 sm:p-10 bg-white rounded-3xl shadow-2xl text-center mb-8"
          >
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-linear-to-tr from-(--primary) to-(--primary-hover) text-(--primary-contrast) shadow-lg shadow-violet-500/30 mb-4 animate-bounce">
              <Trophy size={32} />
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
              {strings.result.title}
            </h1>

            <p className="text-sm text-slate-500 max-w-md mx-auto mb-8 font-medium">
              {pct === 100
                ? strings.result.perfect
                : lang === "uz"
                ? "Siz barcha savollarni yakunladingiz! Quyida to'liq natijalar bilan tanishishingiz mumkin."
                : "Р вЂ™РЎвЂ№ Р В·Р В°Р Р†Р ВµРЎР‚РЎв‚¬Р С‘Р В»Р С‘ РЎвЂљР ВµРЎРѓРЎвЂљ! Р СњР С‘Р В¶Р Вµ Р С—РЎР‚Р ВµР Т‘РЎРѓРЎвЂљР В°Р Р†Р В»Р ВµР Р…РЎвЂ№ Р С—Р С•Р Т‘РЎР‚Р С•Р В±Р Р…РЎвЂ№Р Вµ РЎР‚Р ВµР В·РЎС“Р В»РЎРЉРЎвЂљР В°РЎвЂљРЎвЂ№."}
            </p>

            {/* 3 ta asosiy ko'rsatkich (Vaqt, Ball, Foiz) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-8">
              {/* Sekundamer natijasi */}
              <div className="p-4 rounded-2xl bg-violet-500/10 border border-violet-500/20 text-center">
                <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-violet-700 mb-1">
                  <Timer size={15} />
                  <span>{strings.result.timeSpent}</span>
                </div>
                <div className="text-xl sm:text-2xl font-black text-violet-700 font-mono">
                  {formatDuration(elapsedSeconds, lang)}
                </div>
              </div>

              {/* To'plangan ball */}
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-700 mb-1">
                  <CheckCircle2 size={15} />
                  <span>{strings.result.score}</span>
                </div>
                <div className="text-xl sm:text-2xl font-black text-emerald-600">
                  {correctCount} / {totalCount}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-center">
                <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-rose-700 mb-1">
                  <XCircle size={15} />
                  <span>{strings.result.incorrectCount}</span>
                </div>
                <div className="text-xl sm:text-2xl font-black text-rose-700">
                  {wrongCount}
                </div>
              </div>

              {/* Foiz */}
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center">
                <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-amber-700 mb-1">
                  <Sparkles size={15} />
                  <span>{strings.result.accuracy}</span>
                </div>
                <div className="text-xl sm:text-2xl font-black text-amber-600">
                  {pct}%
                </div>
              </div>
            </div>

            {/* Harakatlar tugmalari */}
            <div className="flex items-center justify-center gap-3 flex-wrap">
              <button
                onClick={handleAgain}
                className="btn-primary text-sm shadow-md shadow-violet-600/30"
              >
                <RotateCcw size={16} />
                <span>{strings.result.retry}</span>
              </button>
              <Link href={`/${encodeURIComponent(fan)}`}>
                <button className="btn-ghost text-sm">
                  <Layers size={16} />
                  <span>{strings.result.chooseTopic}</span>
                </button>
              </Link>
            </div>
          </motion.div>

          {/* Xatolar ustida ishlash / To'g'ri javoblarni ko'rsatish */}
          {wrong.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <h3 className="text-sm font-bold uppercase tracking-wider text-rose-500 flex items-center gap-2">
                  <XCircle size={18} />
                  {strings.result.wrongAnswers} ({wrong.length})
                </h3>
                <span className="text-xs text-slate-500">
                  {lang === "uz" ? "Tarixiy tushuntirishlar" : "Р СџР С•РЎРЏРЎРѓР Р…Р ВµР Р…Р С‘РЎРЏ Р С” Р С•РЎв‚¬Р С‘Р В±Р С”Р В°Р С"}
                </span>
              </div>

              <div className="space-y-3">
                {wrong.map((w, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="glass p-5 rounded-2xl border-l-4 border-l-rose-500 space-y-3"
                  >
                    <p className="font-bold text-sm sm:text-base text-slate-900 leading-snug">
                      {w.savol}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-600 flex items-center gap-2 font-semibold">
                        <XCircle size={16} className="shrink-0" />
                        <span>{strings.result.yourAnswer}: {w.sizniki}</span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center gap-2 font-bold">
                        <CheckCircle2 size={16} className="shrink-0" />
                        <span>{strings.result.correctIs}: {w.togri}</span>
                      </div>
                    </div>

                    {w.izoh && (
                      <div className="p-3 rounded-xl bg-slate-100 text-xs text-slate-600 leading-relaxed">
                        СЂСџвЂ™РЋ <strong>{lang === "uz" ? "Tarixiy fakt" : "Р ВРЎРѓРЎвЂљР С•РЎР‚Р С‘РЎвЂЎР ВµРЎРѓР С”Р С‘Р в„– РЎвЂћР В°Р С”РЎвЂљ"}:</strong> {w.izoh}
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>
          ) : (
            <div className="glass p-8 text-center rounded-3xl border-2 border-emerald-500/30">
              <CheckCircle2 size={40} className="text-emerald-500 mx-auto mb-2" />
              <h3 className="text-base font-bold text-slate-900">
                {lang === "uz" ? "Birorta ham xato yo'q!" : "Р СњР С‘ Р С•Р Т‘Р Р…Р С•Р в„– Р С•РЎв‚¬Р С‘Р В±Р С”Р С‘!"}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {lang === "uz" ? "Mavzuni to'liq va a'lo darajada o'zlashtirgansiz." : "Р вЂ™РЎвЂ№ Р С•РЎвЂљР В»Р С‘РЎвЂЎР Р…Р С• РЎС“РЎРѓР Р†Р С•Р С‘Р В»Р С‘ РЎвЂљР ВµР СРЎС“."}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
