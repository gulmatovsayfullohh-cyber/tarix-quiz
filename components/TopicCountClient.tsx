"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Gamepad2, AlertCircle } from "lucide-react";
import { useQuizStore } from "@/lib/quiz-store";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";
import type { PublicQuestion } from "@/types";

const COUNT_OPTIONS = [5, 10, 15, 20, 30];

export default function TopicCountClient({
  grade,
  subject,
  topic,
}: {
  grade: number;
  subject: string;
  topic: string;
}) {
  const router = useRouter();
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const { setContext, startQuiz } = useQuizStore();

  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(
      `/api/questions?grade=${grade}&subject=${encodeURIComponent(subject)}&topic=${encodeURIComponent(topic)}&limit=100`
    )
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setQuestions(Array.isArray(data?.questions) ? data.questions : []);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [grade, subject, topic]);

  const total = questions.length;
  const options = Array.from(
    new Set([...COUNT_OPTIONS.filter((n) => n < total), total])
  ).filter((n) => n > 0);

  const handleStart = (count: number) => {
    if (count <= 0 || total === 0) return;
    setContext(grade, subject, topic);
    startQuiz(questions, count);
    router.push("/quiz");
  };

  return (
    <div className="site-container max-w-2xl">
      <div className="mb-6">
        <Link
          href={`/grades/${grade}/${encodeURIComponent(subject)}`}
          className="btn-ghost min-h-11 px-4 text-xs"
        >
          <ArrowLeft size={14} />
          <span>{dict.quizFlow.backTopics}</span>
        </Link>
      </div>

      <div className="brutal-card p-6 sm:p-10 text-center space-y-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-[3px] border-(--border) bg-(--accent) text-[#111111]">
          <Gamepad2 size={28} />
        </div>

        <div>
          <span className="inline-block rounded-full border-2 border-(--border) bg-(--bg-muted) px-3.5 py-1 text-xs font-black">
            {grade} • {subject}
          </span>
          <h1 className="mt-3 text-xl sm:text-2xl font-black text-(--text)">
            {topic}
          </h1>
          <p className="mt-2 text-sm text-(--text-muted)">
            {loading
              ? dict.quizFlow.loadingQuestions
              : `${dict.quizFlow.howManyDesc} ${total}`}
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className="h-24 rounded-2xl border-2 border-(--border) bg-(--bg-muted) animate-pulse"
              />
            ))}
          </div>
        ) : total === 0 ? (
          <div className="rounded-2xl border-2 border-(--border) bg-(--bg-muted) p-4 flex items-center justify-center gap-2 text-sm font-bold text-(--text-muted)">
            <AlertCircle size={18} className="text-(--accent)" />
            <span>{dict.quizFlow.noQuestionsInTopic}</span>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
            {options.map((n) => {
              const isAll = n === total;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleStart(n)}
                  className={`min-h-24 rounded-2xl border-[3px] border-(--border) p-4 flex flex-col items-center justify-center gap-1 transition-transform hover:-translate-y-0.5 ${
                    isAll
                      ? "bg-(--accent) text-[#111111] shadow-[4px_4px_0_var(--shadow-color)]"
                      : "bg-(--bg-muted) text-(--text) shadow-[3px_3px_0_var(--shadow-color)]"
                  }`}
                >
                  <span className="text-2xl font-black">{n}</span>
                  <span className="text-xs font-extrabold">
                    {isAll ? dict.quizFlow.allQuestions : dict.quizFlow.questionsWord}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
