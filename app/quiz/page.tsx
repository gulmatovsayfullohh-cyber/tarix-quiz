"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  XCircle,
  Lightbulb,
  ArrowRight,
  Home,
  Timer,
  Award,
} from "lucide-react";
import { useQuizStore } from "@/lib/quiz-store";
import { useSettingsStore } from "@/lib/settings-store";
import { t } from "@/lib/translations";
import Navbar from "@/components/Navbar";

const ABCD = ["A", "B", "C", "D", "E", "F"];

// Javob variantlari rangsiz neutral holatdan boshlanadi.

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins < 10 ? "0" : ""}${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

export default function QuizPage() {
  const router = useRouter();
  const { lang } = useSettingsStore();
  const strings = t[lang];

  const {
    fan,
    mavzu,
    quiz,
    index,
    score,
    elapsedSeconds,
    answer,
    nextQuestion,
    updateTimer,
    finishQuiz,
  } = useQuizStore();
  const timeLimitSeconds = quiz.length * 60;

  const [answered, setAnswered] = useState(false);
  const [chosenIdx, setChosenIdx] = useState<number | null>(null);
  const [correctIdx, setCorrectIdx] = useState<number | null>(null);
  const [showExplain, setShowExplain] = useState(false);

  // Redirect if no quiz loaded
  useEffect(() => {
    if (!fan || quiz.length === 0) {
      router.push("/");
    }
  }, [fan, quiz, router]);

  // Jonli sekundamer (har 1 soniyada yangilanadi)
  useEffect(() => {
    if (!fan || quiz.length === 0) return;
    const interval = setInterval(() => {
      if (updateTimer(timeLimitSeconds) >= timeLimitSeconds) {
        finishQuiz(timeLimitSeconds);
        router.replace("/natija");
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [fan, quiz.length, finishQuiz, router, timeLimitSeconds, updateTimer]);

  if (!fan || quiz.length === 0) return null;

  const q = quiz[index];
  const total = quiz.length;
  const isLast = index === total - 1;
  const progress = ((index + 1) / total) * 100;

  const handleAnswer = (i: number) => {
    if (answered) return;
    const result = answer(i);
    setChosenIdx(i);
    setCorrectIdx(result.correctIndex);
    setAnswered(true);
    if (q.izoh) setShowExplain(true);
  };

  const handleNext = () => {
    if (isLast) {
      finishQuiz(timeLimitSeconds);
      router.push("/natija");
    } else {
      nextQuestion();
      setAnswered(false);
      setChosenIdx(null);
      setCorrectIdx(null);
      setShowExplain(false);
    }
  };

  const getOptionClass = (i: number): string => {
    if (!answered) return "quiz-opt-btn answer-neutral";
    if (i === correctIdx) return "quiz-opt-btn answer-correct";
    if (i === chosenIdx && chosenIdx !== correctIdx) return "quiz-opt-btn answer-wrong";
    return "quiz-opt-btn answer-muted";
  };

  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />

      <main className="section-space flex-1">
        <div className="site-container max-w-3xl">
          {/* Top Info Bar (Sekundamer + Ball + Hisob) */}
          <div className="sticky top-22 z-40 mb-5 flex items-center justify-between gap-3 rounded-2xl border-[3px] border-(--border) bg-(--bg-elevated) p-3 px-4 shadow-[4px_4px_0_var(--shadow-color)] sm:p-4">
            <button
              onClick={() => router.push("/")}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-200 transition-colors"
            >
              <Home size={15} />
              <span className="hidden sm:inline">{strings.quiz.home}</span>
            </button>

            {/* Sekundamer (Jonli vaqt) */}
            <div role="timer" aria-label={lang === "uz" ? "Qolgan vaqt" : "Р С›РЎРѓРЎвЂљР В°Р Р†РЎв‚¬Р ВµР ВµРЎРѓРЎРЏ Р Р†РЎР‚Р ВµР СРЎРЏ"} className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-700 font-mono font-bold text-sm sm:text-base">
              <Timer size={18} className="animate-pulse text-violet-600" />
              <span>{formatTime(Math.max(0, timeLimitSeconds - elapsedSeconds))}</span>
            </div>

            {/* Ball & Savol raqami */}
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-700">
              <span className="flex items-center gap-1 text-emerald-600">
                <Award size={16} />
                {score} {strings.quiz.score}
              </span>
              <span className="text-slate-400">РІР‚Сћ</span>
              <span className="text-violet-600 font-extrabold">
                {index + 1} / {total}
              </span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="progress-track mb-6">
            <motion.div
              className="progress-fill"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            />
          </div>

          {/* Question Area */}
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-5"
            >
              {/* Fan & Mavzu Badges */}
              <div className="flex items-center gap-2 flex-wrap text-xs">
                <span className="px-3 py-1 rounded-full font-bold bg-violet-600 text-white shadow-sm shadow-violet-600/30">
                  {fan}
                </span>
                <span className="px-3 py-1 rounded-full font-medium bg-slate-200 text-slate-700 truncate max-w-xs sm:max-w-md">
                  {mavzu}
                </span>
              </div>

              {/* Savol kartasi (Gimkit/Kahoot katta shinam quti) */}
              <div className="liquid-border p-6 sm:p-8 rounded-3xl text-center">
                <h2 className="text-lg sm:text-2xl font-extrabold text-(--text) leading-relaxed">
                  {q.savol}
                </h2>
                <p className="text-xs text-slate-400 mt-2 font-medium">
                  {strings.quiz.selectAnswer}
                </p>
              </div>

              {/* ABCD Variantlar (Figuralar o'rniga aniq ABCD) */}
              <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
                {q.order.map((opt, i) => (
                  <motion.button
                    key={i}
                    className={getOptionClass(i)}
                    onClick={() => handleAnswer(i)}
                    disabled={answered}
                    whileHover={!answered ? { scale: 1.01 } : {}}
                    whileTap={!answered ? { scale: 0.99 } : {}}
                  >
                    {/* Qat'iy harf (A, B, C, D) */}
                    <span className="quiz-letter">{ABCD[i]}</span>
                    <span className="flex-1 text-sm sm:text-base text-(--text)">
                      {opt.v}
                    </span>
                    {answered && i === correctIdx && (
                      <CheckCircle2 size={24} className="answer-icon ml-auto shrink-0" aria-label="To'g'ri javob" />
                    )}
                    {answered && i === chosenIdx && i !== correctIdx && (
                      <XCircle size={24} className="answer-icon ml-auto shrink-0" aria-label="Xato javob" />
                    )}
                  </motion.button>
                ))}
              </div>

              {/* Izoh / Tushuntirish */}
              <AnimatePresence>
                {showExplain && q.izoh && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3"
                  >
                    <Lightbulb size={20} className="text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-amber-600 mb-1">
                        {strings.quiz.explanation}
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                        {q.izoh}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Keyingi savolga o'tish tugmasi */}
              {answered && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="pt-2"
                >
                  <button
                    onClick={handleNext}
                    className="btn-primary w-full text-base py-3.5 shadow-lg shadow-violet-600/30"
                  >
                    <span>{isLast ? strings.quiz.finish : strings.quiz.next}</span>
                    <ArrowRight size={20} />
                  </button>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
