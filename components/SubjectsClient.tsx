"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Globe2 } from "lucide-react";
import { getSubjectsForGrade } from "@/lib/curriculum";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";

export default function SubjectsClient({ grade }: { grade: number }) {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const subjects = getSubjectsForGrade(grade);

  const labelForSubject = (subj: string) => {
    if (subj.includes("O'zbekiston")) return dict.quizFlow.subjects.uzb;
    if (subj.includes("Jahon")) return dict.quizFlow.subjects.world;
    return dict.quizFlow.subjects.combined;
  };

  return (
    <div className="site-container max-w-3xl">
      <div className="mb-6">
        <Link href="/grades" className="btn-ghost min-h-11 px-4 text-xs">
          <ArrowLeft size={14} />
          <span>{dict.quizFlow.backGrades}</span>
        </Link>
      </div>

      <div className="text-center mb-10">
        <span className="inline-block rounded-full border-2 border-(--border) bg-(--accent) px-3.5 py-1 text-xs font-black text-white mb-3">
          {grade} {dict.quizFlow.gradeLabel}
        </span>
        <h1 className="text-3xl font-black text-(--text)">
          {dict.quizFlow.chooseSubject}
        </h1>
        <p className="mt-2 text-sm text-(--text-muted)">
          {dict.quizFlow.chooseSubjectDesc}
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {subjects.map((subject, index) => (
          <Link
            key={subject}
            href={`/grades/${grade}/${encodeURIComponent(subject)}`}
            className="brutal-card brutal-card-interactive animate-fade-in p-6 flex flex-col justify-between gap-5"
            style={{ animationDelay: `${Math.min(index, 9) * 30}ms` }}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-[2.5px] border-(--border) bg-(--accent) text-white">
              {subject.includes("O'zbekiston") ? (
                <BookOpen size={24} />
              ) : (
                <Globe2 size={24} />
              )}
            </div>
            <div>
              <h2 className="text-xl font-black text-(--text)">
                {labelForSubject(subject)}
              </h2>
              <p className="mt-1 text-xs font-bold text-(--text-muted)">
                {subject}
              </p>
            </div>
            <div className="flex items-center justify-end">
              <span className="btn-primary min-h-11 px-4 text-xs">
                <span>{dict.sections.soloBtn}</span>
                <ArrowRight size={14} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
