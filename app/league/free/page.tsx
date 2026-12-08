"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Sparkles, Trophy, Users } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TopicPicker from "@/components/league/TopicPicker";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";
import { shuffleArray } from "@/lib/quiz-store";
import type { PublicQuestion, Topic } from "@/types";

interface DuelQuestion extends PublicQuestion {
  teamAOptions: { text: string; originalIndex: number }[];
  teamBOptions: { text: string; originalIndex: number }[];
}

interface TeamPick {
  originalIndex: number;
  time: number;
}

export default function FreeLeaguePage() {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const t = dict.league.free;

  const [mode, setMode] = useState<"bamboozle" | "site" | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);

  // Split-screen 2-group duel state
  const [questions, setQuestions] = useState<DuelQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [pickA, setPickA] = useState<TeamPick | null>(null);
  const [pickB, setPickB] = useState<TeamPick | null>(null);
  const [roundResult, setRoundResult] = useState<{
    correctIdx: number;
    deltaA: number;
    deltaB: number;
  } | null>(null);
  const [finished, setFinished] = useState(false);
  const [loadingDuel, setLoadingDuel] = useState(false);

  const startSiteDuel = async (topic: Topic) => {
    setSelectedTopic(topic);
    setLoadingDuel(true);
    try {
      const res = await fetch(
        `/api/questions?grade=${topic.grade}&subject=${encodeURIComponent(
          topic.subject
        )}&topic=${encodeURIComponent(topic.title)}&limit=15`
      );
      const data = await res.json();
      const list: PublicQuestion[] = Array.isArray(data?.questions)
        ? data.questions
        : [];
      const prepared: DuelQuestion[] = shuffleArray(list).map((q) => {
        const base = q.variantlar.map((text, originalIndex) => ({
          text,
          originalIndex,
        }));
        return {
          ...q,
          teamAOptions: shuffleArray(base),
          teamBOptions: shuffleArray(base),
        };
      });
      setQuestions(prepared);
      setQIdx(0);
      setScoreA(0);
      setScoreB(0);
      setPickA(null);
      setPickB(null);
      setRoundResult(null);
      setFinished(false);
    } finally {
      setLoadingDuel(false);
    }
  };

  const evaluateRound = async (a: TeamPick, b: TeamPick, q: DuelQuestion) => {
    const res = await fetch("/api/quiz/check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        questionId: q.id,
        selectedOriginalIndex: a.originalIndex,
      }),
    });
    const data = await res.json();
    const correctIdx = Number(data.correctOriginalIndex);
    const aCorrect = a.originalIndex === correctIdx;
    const bCorrect = b.originalIndex === correctIdx;

    let deltaA = aCorrect ? 1 : -1;
    let deltaB = bCorrect ? 1 : -1;

    if (aCorrect && bCorrect) {
      if (a.time < b.time) deltaA = 2;
      else if (b.time < a.time) deltaB = 2;
    }

    setScoreA((s) => s + deltaA);
    setScoreB((s) => s + deltaB);
    setRoundResult({ correctIdx, deltaA, deltaB });
  };

  const handleTeamPick = (team: "A" | "B", originalIndex: number) => {
    if (roundResult) return;
    const currentQ = questions[qIdx];
    if (!currentQ) return;
    const now = performance.now();

    if (team === "A" && !pickA) {
      const nextA = { originalIndex, time: now };
      setPickA(nextA);
      if (pickB) evaluateRound(nextA, pickB, currentQ);
    } else if (team === "B" && !pickB) {
      const nextB = { originalIndex, time: now };
      setPickB(nextB);
      if (pickA) evaluateRound(pickA, nextB, currentQ);
    }
  };

  const handleNextRound = () => {
    if (qIdx + 1 >= questions.length) {
      setFinished(true);
      const winner =
        scoreA > scoreB ? t.teamA : scoreB > scoreA ? t.teamB : "Draw";
      if (selectedTopic) {
        fetch("/api/league-matches", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            mode: "free_site",
            grade: selectedTopic.grade,
            subject: selectedTopic.subject,
            topic: selectedTopic.title,
            team_a_score: scoreA,
            team_b_score: scoreB,
            winner,
          }),
        }).catch(() => {});
      }
    } else {
      setQIdx((i) => i + 1);
      setPickA(null);
      setPickB(null);
      setRoundResult(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />

      <main className="section-space flex-1">
        <div className="site-container max-w-5xl space-y-6">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <Link href="/league" className="btn-ghost min-h-11 px-4 text-xs">
              <ArrowLeft size={14} />
              <span>{dict.league.backLeagues}</span>
            </Link>

            <a
              href="https://www.baamboozle.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-(--border) bg-(--accent) px-3.5 py-1.5 text-xs font-black text-[#111111]"
            >
              <Sparkles size={14} />
              <span>{t.recommendTip}</span>
              <ExternalLink size={12} />
            </a>
          </div>

          <div className="text-center">
            <h1 className="text-3xl font-black text-(--text)">{t.title}</h1>
            <p className="mt-2 text-sm text-(--text-muted)">{t.subtitle}</p>
          </div>

          {/* Step 1: Choose Bamboozle or Our site itself */}
          {!mode && (
            <div className="grid gap-6 sm:grid-cols-2 max-w-3xl mx-auto">
              <button
                type="button"
                onClick={() => setMode("bamboozle")}
                className="brutal-card brutal-card-interactive p-6 text-left space-y-3"
              >
                <span className="inline-block rounded-full border-2 border-(--border) bg-(--accent) px-3 py-1 text-xs font-black text-[#111111]">
                  {t.recommendTip}
                </span>
                <h2 className="text-2xl font-black">{t.bamboozleCardTitle}</h2>
                <p className="text-sm text-(--text-muted)">
                  {t.bamboozleCardDesc}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode("site")}
                className="brutal-card brutal-card-interactive p-6 text-left space-y-3"
              >
                <span className="inline-block rounded-full border-2 border-(--border) bg-(--bg-muted) px-3 py-1 text-xs font-black">
                  <Users size={12} className="inline mr-1" />2 Groups
                </span>
                <h2 className="text-2xl font-black">{t.siteCardTitle}</h2>
                <p className="text-sm text-(--text-muted)">{t.siteCardDesc}</p>
              </button>
            </div>
          )}

          {/* Step 2: Topic Picker */}
          {mode && !selectedTopic && (
            <div className="space-y-4">
              {mode === "site" && (
                <div className="rounded-2xl border-2 border-(--border) bg-(--bg-muted) p-4 text-center text-sm font-extrabold">
                  {t.divideNotice}
                </div>
              )}
              <TopicPicker
                onSelect={(topic) => {
                  if (mode === "bamboozle") {
                    setSelectedTopic(topic);
                  } else {
                    startSiteDuel(topic);
                  }
                }}
              />
            </div>
          )}

          {/* Bamboozle Link View */}
          {mode === "bamboozle" && selectedTopic && (
            <div className="brutal-card max-w-xl mx-auto p-8 text-center space-y-5">
              <h2 className="text-xl font-black">{selectedTopic.title}</h2>
              {selectedTopic.bamboozle_url ? (
                <a
                  href={selectedTopic.bamboozle_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
                  <span>{t.openTopicLink}</span>
                  <ExternalLink size={16} />
                </a>
              ) : (
                <p className="text-sm font-bold text-(--text-muted)">
                  {t.noLink}
                </p>
              )}
              <div>
                <button
                  type="button"
                  onClick={() => setSelectedTopic(null)}
                  className="btn-ghost text-xs"
                >
                  {t.selectTopicFirst}
                </button>
              </div>
            </div>
          )}

          {/* Our Site Split-Screen 2-Team Duel */}
          {mode === "site" && selectedTopic && (
            <div className="space-y-5">
              {loadingDuel ? (
                <div className="brutal-card p-12 text-center font-extrabold">
                  {dict.quizFlow.loadingQuestions}
                </div>
              ) : questions.length === 0 ? (
                <div className="brutal-card p-8 text-center space-y-4">
                  <p className="font-bold text-(--text-muted)">
                    {dict.quizFlow.noQuestionsInTopic}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedTopic(null)}
                    className="btn-ghost text-xs"
                  >
                    {t.selectTopicFirst}
                  </button>
                </div>
              ) : finished ? (
                <div className="brutal-card max-w-xl mx-auto p-8 text-center space-y-5">
                  <Trophy size={44} className="mx-auto text-(--accent)" />
                  <h2 className="text-2xl font-black">{t.matchOver}</h2>
                  <p className="text-xl font-black text-(--accent)">
                    {scoreA > scoreB
                      ? `${t.teamA} ${t.wins}`
                      : scoreB > scoreA
                      ? `${t.teamB} ${t.wins}`
                      : t.draw}
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-2xl border-2 border-(--border) bg-(--bg-muted) p-4">
                      <div className="text-xs font-black">{t.teamA}</div>
                      <div className="text-3xl font-black">{scoreA}</div>
                    </div>
                    <div className="rounded-2xl border-2 border-(--border) bg-(--bg-muted) p-4">
                      <div className="text-xs font-black">{t.teamB}</div>
                      <div className="text-3xl font-black">{scoreB}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startSiteDuel(selectedTopic)}
                    className="btn-primary"
                  >
                    {t.playAgain}
                  </button>
                </div>
              ) : (
                <>
                  {/* Live Scoreboard + Question */}
                  <div className="brutal-card p-5 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="rounded-xl border-2 border-(--border) bg-(--accent) px-4 py-2 text-[#111111] font-black">
                        {t.teamA}: {scoreA}
                      </div>
                      <span className="text-xs font-black text-(--text-muted)">
                        {qIdx + 1} / {questions.length}
                      </span>
                      <div className="rounded-xl border-2 border-(--border) bg-(--bg-muted) px-4 py-2 font-black">
                        {t.teamB}: {scoreB}
                      </div>
                    </div>

                    <h2 className="text-lg sm:text-2xl font-black text-center text-(--text)">
                      {questions[qIdx].savol}
                    </h2>
                    <p className="text-center text-xs font-bold text-(--text-muted)">
                      {t.scoringRule}
                    </p>
                  </div>

                  {/* Split Screen: Team A (left) vs Team B (right) */}
                  <div className="grid gap-4 md:grid-cols-2">
                    {/* Team A */}
                    <div className="brutal-card p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-black text-base">{t.teamA}</h3>
                        {roundResult && (
                          <span className="text-sm font-black">
                            {roundResult.deltaA > 0
                              ? `+${roundResult.deltaA}`
                              : roundResult.deltaA}
                          </span>
                        )}
                      </div>
                      <div className="grid gap-2.5">
                        {questions[qIdx].teamAOptions.map((opt) => {
                          const selected = pickA?.originalIndex === opt.originalIndex;
                          const isCorrect =
                            roundResult?.correctIdx === opt.originalIndex;
                          let cls = "quiz-opt-btn";
                          if (roundResult) {
                            if (isCorrect) cls += " answer-correct";
                            else if (selected) cls += " answer-wrong";
                          } else if (selected) {
                            cls += " ring-4 ring-(--accent)";
                          }
                          return (
                            <button
                              key={`A-${opt.originalIndex}`}
                              type="button"
                              disabled={Boolean(pickA) || Boolean(roundResult)}
                              onClick={() => handleTeamPick("A", opt.originalIndex)}
                              className={cls}
                            >
                              <span className="font-extrabold text-sm">
                                {opt.text}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Team B */}
                    <div className="brutal-card p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-black text-base">{t.teamB}</h3>
                        {roundResult && (
                          <span className="text-sm font-black">
                            {roundResult.deltaB > 0
                              ? `+${roundResult.deltaB}`
                              : roundResult.deltaB}
                          </span>
                        )}
                      </div>
                      <div className="grid gap-2.5">
                        {questions[qIdx].teamBOptions.map((opt) => {
                          const selected = pickB?.originalIndex === opt.originalIndex;
                          const isCorrect =
                            roundResult?.correctIdx === opt.originalIndex;
                          let cls = "quiz-opt-btn";
                          if (roundResult) {
                            if (isCorrect) cls += " answer-correct";
                            else if (selected) cls += " answer-wrong";
                          } else if (selected) {
                            cls += " ring-4 ring-(--accent)";
                          }
                          return (
                            <button
                              key={`B-${opt.originalIndex}`}
                              type="button"
                              disabled={Boolean(pickB) || Boolean(roundResult)}
                              onClick={() => handleTeamPick("B", opt.originalIndex)}
                              className={cls}
                            >
                              <span className="font-extrabold text-sm">
                                {opt.text}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {roundResult && (
                    <button
                      type="button"
                      onClick={handleNextRound}
                      className="btn-primary w-full"
                    >
                      {qIdx + 1 >= questions.length
                        ? t.finishMatch
                        : t.nextRound}
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
