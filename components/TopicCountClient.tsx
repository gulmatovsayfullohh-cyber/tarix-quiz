"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";
import type { Topic } from "@/types";
import TopicLinkPicker from "@/components/league/TopicLinkPicker";

export default function TopicCountClient({
  grade,
  subject,
  topic,
}: {
  grade: number;
  subject: string;
  topic: string;
}) {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const [topicData, setTopicData] = useState<Topic | null>(null);
  const [completedRequest, setCompletedRequest] = useState("");
  const [failedRequest, setFailedRequest] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const requestKey = `${grade}:${subject}:${topic}:${reload}`;
  const loading = completedRequest !== requestKey;
  const loadError = failedRequest === requestKey;

  useEffect(() => {
    let active = true;
    fetch(`/api/topics?grade=${grade}&subject=${encodeURIComponent(subject)}`)
      .then((response) => {
        if (!response.ok) throw new Error("Topic request failed");
        return response.json();
      })
      .then((topics: Topic[]) => {
        if (!active) return;
        const selected = Array.isArray(topics)
          ? topics.find((item) => item.title.trim().toLocaleLowerCase() === topic.trim().toLocaleLowerCase()) || null
          : null;
        setTopicData(selected);
        setFailedRequest(null);
        setCompletedRequest(requestKey);
      })
      .catch(() => {
        if (active) {
          setTopicData(null);
          setFailedRequest(requestKey);
          setCompletedRequest(requestKey);
        }
      });
    return () => {
      active = false;
    };
  }, [grade, subject, topic, requestKey]);

  return (
    <div className="site-container max-w-2xl space-y-6">
      <Link
        href={`/grades/${grade}/${encodeURIComponent(subject)}`}
        className="btn-ghost min-h-11 px-4 text-xs"
      >
        <ArrowLeft size={14} />
        <span>{dict.quizFlow.backTopics}</span>
      </Link>

      {loading ? (
        <div className="brutal-card animate-pulse p-10 text-center font-extrabold">
          {dict.quizFlow.loadingQuestions}
        </div>
      ) : loadError ? (
        <div className="brutal-card space-y-4 p-8 text-center">
          <p className="text-sm font-bold text-(--text-muted)">
            {dict.quizFlow.loadingFailed}
          </p>
          <button
            type="button"
            onClick={() => setReload((attempt) => attempt + 1)}
            className="btn-primary"
          >
            {dict.result.retry}
          </button>
        </div>
      ) : topicData ? (
        <>
          <TopicLinkPicker topic={topicData} platform="solo" />
          <div className="grid grid-cols-2 gap-3" aria-label="Solo test ko‘rinishlari">
            <Image src="/assets/solo-question-reference.webp" alt="Solo test savol ko‘rinishi" width={360} height={720} className="h-64 w-full rounded-2xl border-2 border-(--border) object-contain bg-(--bg-muted)" />
            <Image src="/assets/solo-reward-reference.webp" alt="Solo test natija va davom etish ko‘rinishi" width={360} height={720} className="h-64 w-full rounded-2xl border-2 border-(--border) object-contain bg-(--bg-muted)" />
          </div>
        </>
      ) : (
        <p className="brutal-card p-8 text-center text-sm font-bold text-(--text-muted)">
          {dict.league.pro.noLink}
        </p>
      )}
    </div>
  );
}
