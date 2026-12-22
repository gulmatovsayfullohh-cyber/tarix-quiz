"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Trophy,
  XCircle,
  CheckCircle2,
  RotateCcw,
  Layers,
  Home,
  Timer,
  Award,
} from "lucide-react";
import { useQuizStore } from "@/lib/quiz-store";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

export default function NatijaPage() {
  const router = useRouter();
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState("");

  const {
    grade,
    fan,
    mavzu,
    score,
    wrong,
    totalCount,
    elapsedSeconds,
    startQuiz,
  } = useQuizStore();

  useEffect(() => {
    if (!fan || !mavzu || !totalCount) return;
    fetch("/api/results", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        fan,
        mavzu,
        grade,
        score,
        total: totalCount,
        time_spent: elapsedSeconds,
        mode: "solo",
      }),
    }).catch(() => {});
  }, [grade, fan, mavzu, score, totalCount, elapsedSeconds]);

  useEffect(() => {
    if (!fan) router.push("/grades");
  }, [fan, router]);

  if (!fan || !mavzu) return null;

  const pct = totalCount > 0 ? Math.round((score / totalCount) * 100) : 0;

  const handleAgain = async () => {
    setRetrying(true);
    setRetryError("");
    try {
      const res = await fetch(
        `/api/questions?grade=${grade}&subject=${encodeURIComponent(fan)}&topic=${encodeURIComponent(mavzu)}&limit=100`
      );
      if (!res.ok) throw new Error("Question request failed");
      const data = await res.json();
      if (Array.isArray(data?.questions) && data.questions.length > 0) {
        startQuiz(data.questions, totalCount || data.questions.length);
        router.push("/quiz");
      } else {
        setRetryError(dict.result.retryFailed);
      }
    } catch {
      setRetryError(dict.result.retryFailed);
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />

      <main className="section-space flex-1">
        <div className="site-container max-w-3xl space-y-6">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <Link href="/" className="btn-ghost min-h-11 px-4 text-xs">
              <Home size={14} />
              <span>{dict.quiz.home}</span>
            </Link>
            <span className="rounded-full border-2 border-(--border) bg-(--bg-muted) px-3.5 py-1 text-xs font-black">
              {grade} • {fan} • {mavzu}
            </span>
          </div>

          {/* Summary Card */}
          <div className="brutal-card animate-fade-in p-6 sm:p-10 text-center space-y-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-[3px] border-(--border) bg-(--accent) text-white">
              <Trophy size={32} />
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-(--text)">
                {dict.result.title}
              </h1>
              {pct === 100 && (
                <p className="mt-2 text-sm font-extrabold text-(--success)">
                  {dict.result.perfect}
                </p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border-2 border-(--border) bg-(--bg-muted) p-4">
                <Award size={20} className="mx-auto text-(--accent) mb-1" />
                <div className="text-2xl font-black">{score}/{totalCount}</div>
                <div className="text-xs font-bold text-(--text-muted)">
                  {dict.result.score}
                </div>
              </div>
              <div className="rounded-2xl border-2 border-(--border) bg-(--bg-muted) p-4">
                <CheckCircle2 size={20} className="mx-auto text-(--success) mb-1" />
                <div className="text-2xl font-black">{pct}%</div>
                <div className="text-xs font-bold text-(--text-muted)">
                  {dict.result.accuracy}
                </div>
              </div>
              <div className="rounded-2xl border-2 border-(--border) bg-(--bg-muted) p-4">
                <Timer size={20} className="mx-auto text-(--text) mb-1" />
                <div className="text-2xl font-black">{formatDuration(elapsedSeconds)}</div>
                <div className="text-xs font-bold text-(--text-muted)">
                  {dict.result.timeSpent}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <button
                type="button"
                disabled={retrying}
                onClick={handleAgain}
                className="btn-primary"
              >
                <RotateCcw size={16} />
                <span>{dict.result.retry}</span>
              </button>
              <Link href={`/grades/${grade}/${encodeURIComponent(fan)}`} className="btn-ghost">
                <Layers size={16} />
                <span>{dict.result.chooseTopic}</span>
              </Link>
            </div>
            {retryError && (
              <p role="alert" className="text-sm font-bold text-(--line)">
                {retryError}
              </p>
            )}
          </div>

          {/* Wrong Answers */}
          {wrong.length > 0 && (
            <div className="brutal-card animate-fade-in p-6 space-y-4">
              <h2 className="text-lg font-black flex items-center gap-2 text-(--text)">
                <XCircle size={20} className="text-(--danger)" />
                <span>{dict.result.wrongAnswers} ({wrong.length})</span>
              </h2>
              <div className="space-y-3">
                {wrong.map((item, idx) => (
                  <div
                    key={idx}
                    className="animate-fade-in rounded-2xl border-2 border-(--border) bg-(--bg-muted) p-4 space-y-1.5"
                    style={{ animationDelay: `${Math.min(idx, 9) * 30}ms` }}
                  >
                    <p className="font-extrabold text-sm text-(--text)">
                      {idx + 1}. {item.savol}
                    </p>
                    <p className="text-xs font-bold text-(--danger)">
                      {dict.result.yourAnswer}: {item.sizniki}
                    </p>
                    <p className="text-xs font-bold text-(--success)">
                      {dict.result.correctIs}: {item.togri}
                    </p>
                    {item.izoh && (
                      <p className="text-xs text-(--text-muted) pt-1">
                        {item.izoh}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
