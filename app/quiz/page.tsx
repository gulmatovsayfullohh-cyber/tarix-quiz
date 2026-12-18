"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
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
import { getDict } from "@/lib/i18n";
import Navbar from "@/components/Navbar";

const ABCD = ["A", "B", "C", "D"];

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins < 10 ? "0" : ""}${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

export default function QuizPage() {
  const router = useRouter();
  const { lang } = useSettingsStore();
  const dict = getDict(lang);

  const {
    grade,
    fan,
    mavzu,
    quiz,
    index,
    score,
    elapsedSeconds,
    recordAnswer,
    nextQuestion,
    updateTimer,
    finishQuiz,
  } = useQuizStore();

  const [checking, setChecking] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [chosenDisplayIdx, setChosenDisplayIdx] = useState<number | null>(null);
  const [correctDisplayIdx, setCorrectDisplayIdx] = useState<number | null>(null);
  const [explanation, setExplanation] = useState("");

  useEffect(() => {
    if (!fan || quiz.length === 0) {
      router.push("/grades");
    }
  }, [fan, quiz.length, router]);

  useEffect(() => {
    if (!fan || quiz.length === 0) return;
    const interval = setInterval(() => updateTimer(), 1000);
    return () => clearInterval(interval);
  }, [fan, quiz.length, updateTimer]);

  if (!fan || quiz.length === 0) return null;

  const q = quiz[index];
  if (!q) return null;
  const total = quiz.length;
  const isLast = index === total - 1;
  const progress = ((index + 1) / total) * 100;

  const handleAnswer = async (displayIdx: number) => {
    if (answered || checking) return;
    const picked = q.shuffledOptions[displayIdx];
    if (!picked) return;

    setChecking(true);
    try {
      const res = await fetch("/api/quiz/check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          questionId: q.id,
          selectedOriginalIndex: picked.originalIndex,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();

      const foundCorrectDisplayIdx = q.shuffledOptions.findIndex(
        (opt) => opt.originalIndex === data.correctOriginalIndex
      );

      setChosenDisplayIdx(displayIdx);
      setCorrectDisplayIdx(foundCorrectDisplayIdx);
      setExplanation(data.explanation || "");
      setAnswered(true);

      recordAnswer({
        chosenText: picked.text,
        correct: Boolean(data.correct),
        correctText: data.correctText || "",
        explanation: data.explanation || "",
      });
    } finally {
      setChecking(false);
    }
  };

  const handleNext = () => {
    if (isLast) {
      finishQuiz();
      router.push("/natija");
    } else {
      nextQuestion();
      setAnswered(false);
      setChosenDisplayIdx(null);
      setCorrectDisplayIdx(null);
      setExplanation("");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />

      <main className="section-space flex-1">
        <div className="site-container max-w-3xl">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-2 mb-5 flex-wrap">
            <Link href="/grades" className="btn-ghost min-h-11 px-3.5 text-xs">
              <Home size={14} />
              <span>{dict.quiz.home}</span>
            </Link>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-(--border) bg-(--bg-elevated) px-3.5 py-1.5 text-xs font-black">
                <Timer size={14} className="text-(--accent)" />
                <span>{formatTime(elapsedSeconds)}</span>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-(--border) bg-(--accent) px-3.5 py-1.5 text-xs font-black text-[#111111]">
                <Award size={14} />
                <span>
                  {dict.quiz.score}: {score}
                </span>
              </span>
            </div>
          </div>

          {/* Progress */}
          <div className="mb-6">
            <div className="flex items-center justify-between text-xs font-extrabold text-(--text-muted) mb-2">
              <span className="truncate max-w-[70%]">
                {grade} • {fan} • {mavzu}
              </span>
              <span>
                {index + 1} / {total}
              </span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>

          {/* Question Card */}
          <div className="brutal-card p-6 sm:p-8 mb-6 animate-fade-in">
            <h2 className="text-lg sm:text-xl font-black text-(--text) leading-snug mb-6">
              {q.savol}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {q.shuffledOptions.map((opt, i) => {
                const isSelected = chosenDisplayIdx === i;
                const isCorrect = correctDisplayIdx === i;
                let stateClass = "";
                if (answered) {
                  if (isCorrect) stateClass = "answer-correct";
                  else if (isSelected) stateClass = "answer-wrong";
                  else stateClass = "answer-muted";
                }

                return (
                  <button
                    key={`${q.id}-${opt.originalIndex}`}
                    type="button"
                    disabled={answered || checking}
                    onClick={() => handleAnswer(i)}
                    className={`quiz-opt-btn ${stateClass}`}
                  >
                    <span className="quiz-letter">{ABCD[i]}</span>
                    <span className="flex-1 text-sm sm:text-base font-extrabold leading-snug">
                      {opt.text}
                    </span>
                    {answered && isCorrect && (
                      <CheckCircle2 size={20} className="shrink-0" />
                    )}
                    {answered && isSelected && !isCorrect && (
                      <XCircle size={20} className="shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {checking && (
              <p className="mt-4 text-xs font-bold text-(--text-muted)">
                {dict.quiz.checking}
              </p>
            )}
          </div>

          {/* Explanation */}
          {answered && explanation && (
            <div className="mb-6 rounded-2xl border-[3px] border-(--border) bg-(--bg-muted) p-4 sm:p-5 flex items-start gap-3 animate-fade-in">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-(--accent) text-[#111111] border-2 border-(--border)">
                <Lightbulb size={18} />
              </div>
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-(--text)">
                  {dict.quiz.explanation}
                </h4>
                <p className="mt-1 text-sm font-semibold text-(--text-muted)">
                  {explanation}
                </p>
              </div>
            </div>
          )}

          {/* Next Button */}
          {answered ? (
            <button
              type="button"
              onClick={handleNext}
              className="btn-primary w-full text-base py-3.5"
            >
              <span>{isLast ? dict.quiz.finish : dict.quiz.next}</span>
              <ArrowRight size={18} />
            </button>
          ) : (
            <p className="text-center text-xs font-bold text-(--text-muted)">
              {dict.quiz.selectAnswer}
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
