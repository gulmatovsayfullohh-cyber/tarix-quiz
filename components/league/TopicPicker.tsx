"use client";

import { useEffect, useState } from "react";
import { GRADES, getSubjectsForGrade, isSingleSubjectGrade } from "@/lib/curriculum";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";
import type { Topic } from "@/types";

interface TopicPickerProps {
  onSelect: (topic: Topic) => void;
}

export default function TopicPicker({ onSelect }: TopicPickerProps) {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);

  const [grade, setGrade] = useState<number>(8);
  const subjects = getSubjectsForGrade(grade);
  const [subject, setSubject] = useState<string>(subjects[0]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [completedRequest, setCompletedRequest] = useState("");
  const [failedRequest, setFailedRequest] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const requestKey = `${grade}:${subject}:${reload}`;
  const loading = completedRequest !== requestKey;
  const loadError = failedRequest === requestKey;

  useEffect(() => {
    let active = true;
    fetch(`/api/topics?grade=${grade}&subject=${encodeURIComponent(subject)}`)
      .then((response) => {
        if (!response.ok) throw new Error("Topic request failed");
        return response.json();
      })
      .then((data) => {
        if (!active) return;
        setTopics(Array.isArray(data) ? data : []);
        setFailedRequest(null);
        setCompletedRequest(requestKey);
      })
      .catch(() => {
        if (active) {
          setTopics([]);
          setFailedRequest(requestKey);
          setCompletedRequest(requestKey);
        }
      });
    return () => {
      active = false;
    };
  }, [grade, subject, requestKey]);

  return (
    <div className="brutal-card p-5 sm:p-6 space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-black uppercase text-(--text-muted) mb-1.5">
            {dict.admin.grade}
          </label>
          <select
            value={grade}
            onChange={(e) => {
              const nextGrade = Number(e.target.value);
              const nextSubjects = getSubjectsForGrade(nextGrade);
              setGrade(nextGrade);
              if (!nextSubjects.includes(subject)) setSubject(nextSubjects[0]);
            }}
            className="modern-input"
          >
            {GRADES.map((g) => (
              <option key={g} value={g}>
                {g} {dict.quizFlow.gradeLabel}
              </option>
            ))}
          </select>
        </div>

        {!isSingleSubjectGrade(grade) ? (
          <div>
            <label className="block text-xs font-black uppercase text-(--text-muted) mb-1.5">
              {dict.admin.subject}
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="modern-input"
            >
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="flex items-end">
            <p className="text-xs font-bold text-(--text-muted) rounded-xl border-2 border-(--border) bg-(--bg-muted) p-3 w-full">
              {dict.quizFlow.singleSubjectNote}
            </p>
          </div>
        )}
      </div>

      <div>
        <p className="text-xs font-black uppercase text-(--text-muted) mb-2">
          {dict.quizFlow.chooseTopic}
        </p>
        {loading ? (
          <div className="h-24 rounded-2xl bg-(--bg-muted) animate-pulse" />
        ) : loadError ? (
          <div className="flex flex-col items-center gap-2 py-4 text-sm font-bold text-(--text-muted)">
            <p>{dict.quizFlow.loadingFailed}</p>
            <button
              type="button"
              onClick={() => setReload((attempt) => attempt + 1)}
              className="btn-ghost min-h-10 px-4 text-xs"
            >
              {dict.result.retry}
            </button>
          </div>
        ) : topics.length === 0 ? (
          <p className="text-sm font-bold text-(--text-muted) py-4">
            {dict.quizFlow.noTopics}
          </p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {topics.map((t, index) => (
              <button
                key={`${t.grade}-${t.subject}-${t.title}`}
                type="button"
                onClick={() => onSelect(t)}
                className="animate-fade-in min-h-13 rounded-2xl border-[2.5px] border-(--border) bg-(--bg-muted) px-4 py-3 text-left text-sm font-extrabold text-(--text) hover:bg-(--accent) hover:text-white transition-colors flex items-center justify-between gap-2"
                style={{ animationDelay: `${Math.min(index, 9) * 30}ms` }}
              >
                <span className="truncate">{t.title}</span>
                <span className="text-xs font-black shrink-0">
                  {t.questionCount ?? 0}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
