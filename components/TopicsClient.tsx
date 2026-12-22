"use client";

import Link from "next/link";
import { ArrowLeft, ChevronRight, Info } from "lucide-react";
import { isSingleSubjectGrade } from "@/lib/curriculum";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";
import type { Topic } from "@/types";

export default function TopicsClient({
  grade,
  subject,
  topics,
}: {
  grade: number;
  subject: string;
  topics: Topic[];
}) {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const singleSubject = isSingleSubjectGrade(grade);

  const backHref = singleSubject ? "/grades" : `/grades/${grade}`;
  const backLabel = singleSubject ? dict.quizFlow.backGrades : dict.quizFlow.backSubjects;

  return (
    <div className="site-container max-w-3xl">
      <div className="mb-6">
        <Link href={backHref} className="btn-ghost min-h-11 px-4 text-xs">
          <ArrowLeft size={14} />
          <span>{backLabel}</span>
        </Link>
      </div>

      <div className="mb-8">
        <span className="inline-block rounded-full border-2 border-(--border) bg-(--accent) px-3.5 py-1 text-xs font-black text-white">
          {grade} {dict.quizFlow.gradeLabel} • {subject}
        </span>
        <h1 className="mt-3 text-2xl sm:text-3xl font-black text-(--text)">
          {dict.quizFlow.chooseTopic}
        </h1>
        <p className="mt-1 text-sm text-(--text-muted)">
          {dict.quizFlow.chooseTopicDesc}
        </p>

        {singleSubject && (
          <div className="mt-4 flex items-center gap-2.5 rounded-2xl border-2 border-(--border) bg-(--bg-muted) p-3.5 text-xs font-bold text-(--text)">
            <Info size={18} className="shrink-0 text-(--accent)" />
            <span>{dict.quizFlow.singleSubjectNote}</span>
          </div>
        )}
      </div>

      {topics.length === 0 ? (
        <div className="brutal-card p-8 text-center text-sm font-bold text-(--text-muted)">
          {dict.quizFlow.noTopics}
        </div>
      ) : (
        <div className="space-y-3">
          {topics.map((topic, idx) => (
            <Link
              key={`${topic.grade}-${topic.subject}-${topic.title}`}
              href={`/grades/${grade}/${encodeURIComponent(subject)}/${encodeURIComponent(topic.title)}`}
              className="brutal-card brutal-card-interactive animate-fade-in p-4 sm:p-5 flex items-center justify-between gap-4"
              style={{ animationDelay: `${Math.min(idx, 9) * 30}ms` }}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-(--border) bg-(--accent) text-sm font-black text-white">
                  {idx + 1}
                </div>
                <div className="min-w-0">
                  <h2 className="font-extrabold text-sm sm:text-base text-(--text) truncate">
                    {topic.title}
                  </h2>
                  <p className="text-xs font-bold text-(--text-muted)">
                    {topic.questionCount ?? 0} {dict.quizFlow.questionsWord}
                  </p>
                </div>
              </div>

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-(--border) bg-(--bg-muted) text-(--text)">
                <ChevronRight size={16} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
