"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, GraduationCap } from "lucide-react";
import { GRADES, isSingleSubjectGrade, COMBINED_SUBJECT } from "@/lib/curriculum";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";

export default function GradesClient() {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);

  return (
    <div className="site-container max-w-4xl">
      <div className="mb-6">
        <Link href="/" className="btn-ghost min-h-11 px-4 text-xs">
          <ArrowLeft size={14} />
          <span>{dict.quiz.home}</span>
        </Link>
      </div>

      <div className="text-center mb-10">
        <h1 className="text-3xl sm:text-4xl font-black text-(--text)">
          {dict.quizFlow.chooseGrade}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-(--text-muted)">
          {dict.quizFlow.chooseGradeDesc}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {GRADES.map((g, index) => {
          const href = isSingleSubjectGrade(g)
            ? `/grades/${g}/${encodeURIComponent(COMBINED_SUBJECT)}`
            : `/grades/${g}`;
          return (
            <Link
              key={g}
              href={href}
              className="brutal-card brutal-card-interactive animate-fade-in p-6 flex flex-col items-center justify-center gap-3 text-center"
              style={{ animationDelay: `${Math.min(index, 9) * 30}ms` }}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-[2.5px] border-(--border) bg-(--accent) text-white">
                <GraduationCap size={24} />
              </div>
              <div>
                <div className="text-2xl font-black text-(--text)">
                  {g} {dict.quizFlow.gradeLabel}
                </div>
                {isSingleSubjectGrade(g) && (
                  <div className="mt-1 text-xs font-bold text-(--text-muted)">
                    {dict.quizFlow.subjects.combined}
                  </div>
                )}
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-black text-(--accent)">
                <ArrowRight size={14} />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
