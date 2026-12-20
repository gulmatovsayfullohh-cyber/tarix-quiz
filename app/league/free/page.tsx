"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Sparkles, Trophy, Users } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TopicPicker from "@/components/league/TopicPicker";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";
import { shuffleArray } from "@/lib/quiz-store";
import {
  getTeamAnswerIndex,
  getTeamKeyLabel,
  scoreTeamAnswers,
  type DuelTeam,
  type TeamPick,
} from "@/lib/team-duel";
import type { PublicQuestion, Topic } from "@/types";

interface DuelQuestion extends PublicQuestion {
  teamAOptions: { text: string; originalIndex: number }[];
  teamBOptions: { text: string; originalIndex: number }[];
}

interface RoundResult {
  correctIdx: number;
  deltaA: number;
  deltaB: number;
}

const ANSWER_TIMEOUTS = [10, 20, 30];
const QUESTION_COUNTS = [5, 10, 15];

function AnimatedScore({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(value);
  const previousValue = useRef(value);

  useEffect(() => {
    const from = previousValue.current;
    if (from === value) return;
    const startedAt = performance.now();
    let frame = 0;

    const update = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / 360);
      setDisplayValue(Math.round(from + (value - from) * progress));
      if (progress < 1) {
        frame = requestAnimationFrame(update);
      } else {
        previousValue.current = value;
      }
    };

    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{displayValue}</>;
}

function QuestionCountdown({
  startedAt,
  timeoutSeconds,
  secondsLabel,
  onExpire,
}: {
  startedAt: number;
  timeoutSeconds: number;
  secondsLabel: string;
  onExpire: () => void;
}) {
  const [remaining, setRemaining] = useState(timeoutSeconds);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    let timer = 0;
    const update = () => {
      const secondsLeft = Math.max(
        0,
        timeoutSeconds - (performance.now() - startedAt) / 1000
      );
      setRemaining(secondsLeft);
      if (secondsLeft === 0) {
        window.clearInterval(timer);
        onExpireRef.current();
      }
    };

    timer = window.setInterval(update, 100);
    return () => window.clearInterval(timer);
  }, [startedAt, timeoutSeconds]);

  return (
    <p className="mt-1 text-xs font-extrabold tabular-nums" aria-live="off">
      {Math.ceil(remaining)} {secondsLabel}
    </p>
  );
}

function progressText(template: string, current: number, total: number) {
  return template
    .replace("{current}", String(current))
    .replace("{total}", String(total));
}

export default function FreeLeaguePage() {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const t = dict.league.free;

  const [mode, setMode] = useState<"bamboozle" | "site" | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [questionCount, setQuestionCount] = useState("all");
  const [timeoutSeconds, setTimeoutSeconds] = useState(20);
  const [teamNameA, setTeamNameA] = useState("");
  const [teamNameB, setTeamNameB] = useState("");
  const [questions, setQuestions] = useState<DuelQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [pickA, setPickA] = useState<TeamPick | null>(null);
  const [pickB, setPickB] = useState<TeamPick | null>(null);
  const [roundResult, setRoundResult] = useState<RoundResult | null>(null);
  const [finished, setFinished] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [loadingDuel, setLoadingDuel] = useState(false);
  const [roundError, setRoundError] = useState("");
  const [duelError, setDuelError] = useState("");
  const [saveError, setSaveError] = useState("");

  const [roundStartedAt, setRoundStartedAt] = useState(0);
  const evaluatingRound = useRef(false);
  const currentQuestion = questions[qIdx];
  const displayNameA = teamNameA.trim() || t.teamA;
  const displayNameB = teamNameB.trim() || t.teamB;
  const availableCount = selectedTopic?.questionCount ?? 0;
  const questionCountChoices = QUESTION_COUNTS.filter(
    (count) => count <= availableCount
  );
  const questionProgress = ((qIdx + 1) / questions.length) * 100;

  const startSiteDuel = async () => {
    if (!selectedTopic) return;
    setLoadingDuel(true);
    setDuelError("");
    setSaveError("");
    setGameStarted(false);
    try {
      const limit =
        questionCount === "all" ? 100 : Number.parseInt(questionCount, 10);
      const response = await fetch(
        `/api/questions?grade=${selectedTopic.grade}&subject=${encodeURIComponent(
          selectedTopic.subject
        )}&topic=${encodeURIComponent(selectedTopic.title)}&limit=${limit}`
      );
      if (!response.ok) throw new Error(`Question request failed (${response.status}).`);
      const data = await response.json();
      const list: PublicQuestion[] = Array.isArray(data?.questions)
        ? data.questions
        : [];
      const prepared: DuelQuestion[] = shuffleArray(list).map((question) => {
        const base = question.variantlar.map((text, originalIndex) => ({
          text,
          originalIndex,
        }));
        const teamAOptions = shuffleArray(base);
        let teamBOptions = shuffleArray(base);
        if (
          teamBOptions.every(
            (option, index) =>
              option.originalIndex === teamAOptions[index]?.originalIndex
          )
        ) {
          teamBOptions = [...teamBOptions.slice(1), teamBOptions[0]];
        }
        return { ...question, teamAOptions, teamBOptions };
      });

      if (prepared.length === 0) {
        setDuelError(dict.quizFlow.noQuestionsInTopic);
        return;
      }

      setQuestions(prepared);
      setQIdx(0);
      setScoreA(0);
      setScoreB(0);
      setPickA(null);
      setPickB(null);
      setRoundResult(null);
      setFinished(false);
      setRoundError("");
      evaluatingRound.current = false;
      setRoundStartedAt(performance.now());
      setGameStarted(true);
    } catch {
      setDuelError(t.loadingError);
    } finally {
      setLoadingDuel(false);
    }
  };

  const finishRound = useCallback(
    async (
      question: DuelQuestion,
      answerA: TeamPick | null,
      answerB: TeamPick | null
    ) => {
      if (evaluatingRound.current) return;
      evaluatingRound.current = true;
      setRoundError("");
      try {
        const selected = answerA || answerB;
        const response = await fetch("/api/quiz/check", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            questionId: question.id,
            selectedOriginalIndex: selected?.originalIndex ?? 0,
          }),
        });
        if (!response.ok) {
          throw new Error(`Answer verification failed (${response.status}).`);
        }
        const data = await response.json();
        const correctIdx = Number(data.correctOriginalIndex);
        if (!Number.isInteger(correctIdx) || correctIdx < 0 || correctIdx > 3) {
          throw new Error("The answer verification response is invalid.");
        }

        const { deltaA, deltaB } = scoreTeamAnswers(
          correctIdx,
          answerA,
          answerB
        );
        setScoreA((score) => score + deltaA);
        setScoreB((score) => score + deltaB);
        setRoundResult({ correctIdx, deltaA, deltaB });
      } catch {
        evaluatingRound.current = false;
        setRoundError(t.verificationError);
      }
    },
    [t.verificationError]
  );

  const handleTeamPick = useCallback(
    (team: DuelTeam, originalIndex: number) => {
      if (roundResult || evaluatingRound.current || !currentQuestion) return;
      const pick = {
        originalIndex,
        answeredAt: Math.max(0, performance.now() - roundStartedAt),
      };

      if (team === "A" && !pickA) {
        setPickA(pick);
        if (pickB) void finishRound(currentQuestion, pick, pickB);
      } else if (team === "B" && !pickB) {
        setPickB(pick);
        if (pickA) void finishRound(currentQuestion, pickA, pick);
      }
    },
    [currentQuestion, finishRound, pickA, pickB, roundResult, roundStartedAt]
  );

  const handleTimeout = useCallback(() => {
    if (currentQuestion) {
      void finishRound(currentQuestion, pickA, pickB);
    }
  }, [currentQuestion, finishRound, pickA, pickB]);

  const handleNextRound = useCallback(() => {
    if (qIdx + 1 >= questions.length) {
      setFinished(true);
      if (selectedTopic) {
        void fetch("/api/league-matches", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            mode: "free_site",
            grade: selectedTopic.grade,
            subject: selectedTopic.subject,
            topic: selectedTopic.title,
            team_a_name: displayNameA,
            team_b_name: displayNameB,
            team_a_score: scoreA,
            team_b_score: scoreB,
            winner:
              scoreA > scoreB
                ? displayNameA
                : scoreB > scoreA
                  ? displayNameB
                  : t.draw,
          }),
        })
          .then(async (response) => {
            const result = await response.json();
            if (!response.ok || result.stored === false) {
              throw new Error("Could not save league result.");
            }
          })
          .catch(() => setSaveError(t.saveMatchError));
      }
      return;
    }

    evaluatingRound.current = false;
    setRoundStartedAt(performance.now());
    setQIdx((index) => index + 1);
    setPickA(null);
    setPickB(null);
    setRoundResult(null);
    setRoundError("");
  }, [
    displayNameA,
    displayNameB,
    qIdx,
    questions.length,
    scoreA,
    scoreB,
    selectedTopic,
    t.draw,
    t.saveMatchError,
  ]);

  useEffect(() => {
    if (!gameStarted || !currentQuestion || finished) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return;
      }

      if (roundResult && (event.code === "Space" || event.code === "Enter")) {
        event.preventDefault();
        handleNextRound();
        return;
      }
      if (roundResult || evaluatingRound.current) return;

      const teamAIndex = getTeamAnswerIndex("A", event.code);
      const teamBIndex = getTeamAnswerIndex("B", event.code);
      if (teamAIndex !== null && !pickA) {
        const option = currentQuestion.teamAOptions[teamAIndex];
        if (option) handleTeamPick("A", option.originalIndex);
      } else if (teamBIndex !== null && !pickB) {
        const option = currentQuestion.teamBOptions[teamBIndex];
        if (option) handleTeamPick("B", option.originalIndex);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    currentQuestion,
    finished,
    gameStarted,
    handleNextRound,
    handleTeamPick,
    pickA,
    pickB,
    roundResult,
  ]);

  if (gameStarted && currentQuestion && !finished) {
    return (
      <main className="team-stage-shell relative isolate bg-(--bg) text-(--line)">
        <div className="team-stage-top">
          <Link href="/league" className="btn-ghost min-h-10 px-3 text-xs">
            <ArrowLeft size={14} />
            <span>{dict.league.backLeagues}</span>
          </Link>
        </div>

        <section
          key={currentQuestion.id}
          className="team-stage-question brutal-card"
        >
          <p className="text-xs font-black uppercase tracking-wide">
            {progressText(t.questionProgress, qIdx + 1, questions.length)}
          </p>
          <p className="text-xs font-black uppercase tracking-widest">
            {selectedTopic?.title}
          </p>
          <div className="my-1 flex items-center justify-center gap-3 text-sm font-black sm:text-lg">
            <span className="max-w-[35%] truncate">{displayNameA}</span>
            <span className="text-xl tabular-nums sm:text-2xl">
              <AnimatedScore value={scoreA} /> : <AnimatedScore value={scoreB} />
            </span>
            <span className="max-w-[35%] truncate">{displayNameB}</span>
          </div>
          <div
            className="h-1.5 overflow-hidden rounded-full bg-(--block)"
            role="progressbar"
            aria-label={progressText(
              t.questionProgress,
              qIdx + 1,
              questions.length
            )}
            aria-valuemin={0}
            aria-valuemax={questions.length}
            aria-valuenow={qIdx + 1}
          >
            <div
              className="h-full w-full origin-left bg-(--block-strong) transition-transform duration-200"
              style={{ transform: `scaleX(${questionProgress / 100})` }}
            />
          </div>
          <h1 className="mt-2 text-[clamp(24px,3vw,44px)] font-black leading-tight">
            {currentQuestion.savol}
          </h1>
          {(pickA || pickB) && !roundResult && (
            <p className="mt-1 text-xs font-black">{t.answerWaiting}</p>
          )}
          <QuestionCountdown
            key={currentQuestion.id}
            startedAt={roundStartedAt}
            timeoutSeconds={timeoutSeconds}
            secondsLabel={t.secondsShort}
            onExpire={handleTimeout}
          />
        </section>

        <div className="team-stage-divider" aria-hidden="true" />
        <div className="team-stage-panels">
          {(["A", "B"] as const).map((team) => {
            const isTeamA = team === "A";
            const options = isTeamA
              ? currentQuestion.teamAOptions
              : currentQuestion.teamBOptions;
            const pick = isTeamA ? pickA : pickB;
            const delta = isTeamA
              ? roundResult?.deltaA
              : roundResult?.deltaB;

            return (
              <section
                key={team}
                className={`team-stage-panel brutal-card ${
                  pick && !roundResult ? "team-panel-locked" : ""
                }`}
                aria-label={isTeamA ? displayNameA : displayNameB}
              >
                <header className="flex items-center justify-between gap-2">
                  <h2 className="truncate text-lg font-black sm:text-2xl">
                    {isTeamA ? displayNameA : displayNameB}
                  </h2>
                  {roundResult ? (
                    <span
                      key={`${qIdx}-${team}-${delta}`}
                      className="team-score-float text-lg font-black"
                    >
                      {delta !== undefined && delta > 0 ? `+${delta}` : delta}
                    </span>
                  ) : pick ? (
                    <span role="status" className="text-xs font-black">
                      {t.answerAccepted}
                    </span>
                  ) : null}
                </header>

                <div className="grid gap-2">
                  {options.map((option, index) => {
                    const selected = pick?.originalIndex === option.originalIndex;
                    const isCorrect =
                      roundResult?.correctIdx === option.originalIndex;
                    const letter = ["A", "B", "C", "D"][index];
                    let className = "quiz-opt-btn";
                    if (roundResult) {
                      if (isCorrect) className += " answer-correct";
                      else if (selected) className += " answer-wrong";
                      else className += " answer-muted";
                    } else if (selected) {
                      className += " team-answer-selected";
                    }

                    return (
                      <button
                        key={`${team}-${option.originalIndex}`}
                        type="button"
                        disabled={Boolean(pick) || Boolean(roundResult)}
                        onClick={() =>
                          handleTeamPick(team, option.originalIndex)
                        }
                        className={className}
                      >
                        <span className="quiz-letter">{letter}</span>
                        <span className="min-w-0 flex-1 text-sm font-extrabold sm:text-base">
                          {option.text}
                        </span>
                        <span className="team-key-badge">
                          {getTeamKeyLabel(team, index)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {roundError && (
          <div className="team-stage-alert" role="alert">
            <span>{roundError}</span>
            <button
              type="button"
              className="btn-primary min-h-10 px-3 text-xs"
              onClick={() =>
                void finishRound(currentQuestion, pickA, pickB)
              }
            >
              {dict.result.retry}
            </button>
          </div>
        )}

        {roundResult && (
          <div className="team-stage-next">
            <p className="text-xs font-black">{t.scoringRule}</p>
            <button
              type="button"
              onClick={handleNextRound}
              className="btn-primary min-h-11 px-5 text-sm"
            >
              {qIdx + 1 >= questions.length ? t.finishMatch : t.nextRound}
              <span className="text-xs opacity-80">Space / Enter</span>
            </button>
          </div>
        )}
      </main>
    );
  }

  if (gameStarted && finished) {
    const winner =
      scoreA > scoreB
        ? `${displayNameA} ${t.wins}`
        : scoreB > scoreA
          ? `${displayNameB} ${t.wins}`
          : t.draw;

    return (
      <main className="team-stage-shell team-stage-finished bg-(--bg) text-(--line)">
        <section className="team-final-card brutal-card team-celebration">
          <Trophy size={48} className="mx-auto text-(--block-strong)" />
          <h1 className="text-3xl font-black">{t.matchOver}</h1>
          <p className="text-xl font-black text-(--block-strong)">{winner}</p>
          <p className="text-sm font-bold">{selectedTopic?.title}</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border-2 border-(--line) bg-(--block) p-3">
              <p className="truncate text-sm font-black">{displayNameA}</p>
              <p className="text-3xl font-black tabular-nums">
                <AnimatedScore value={scoreA} />
              </p>
            </div>
            <div className="rounded-xl border-2 border-(--line) bg-(--block) p-3">
              <p className="truncate text-sm font-black">{displayNameB}</p>
              <p className="text-3xl font-black tabular-nums">
                <AnimatedScore value={scoreB} />
              </p>
            </div>
          </div>
          {saveError && (
            <p role="alert" className="text-sm font-bold text-(--line)">
              {saveError}
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => void startSiteDuel()}
              className="btn-primary"
            >
              {t.playAgain}
            </button>
            <button
              type="button"
              onClick={() => {
                setGameStarted(false);
                setFinished(false);
                setSelectedTopic(null);
                setMode(null);
              }}
              className="btn-ghost"
            >
              {dict.league.backLeagues}
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-(--bg) text-(--line)">
      <Navbar />
      <main className="section-space flex-1">
        <div className="site-container max-w-5xl space-y-6">
          <div className="flex items-center justify-between gap-3">
            <Link href="/league" className="btn-ghost min-h-11 px-4 text-xs">
              <ArrowLeft size={14} />
              <span>{dict.league.backLeagues}</span>
            </Link>
            {selectedTopic && (
              <span className="truncate text-right text-xs font-black">
                {selectedTopic.title}
              </span>
            )}
          </div>

          <header className="text-center">
            <h1 className="text-3xl font-black">{t.title}</h1>
            <p className="mt-2 text-sm text-(--text-muted)">{t.subtitle}</p>
          </header>

          {!selectedTopic ? (
            <TopicPicker onSelect={setSelectedTopic} />
          ) : !mode ? (
            <div className="grid mx-auto max-w-3xl gap-5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode("bamboozle")}
                className="brutal-card brutal-card-interactive space-y-3 p-6 text-left"
              >
                <span className="inline-flex items-center gap-1 rounded-full border-2 border-(--line) bg-(--block-strong) px-3 py-1 text-xs font-black text-(--bg)">
                  <Sparkles size={13} />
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
                className="brutal-card brutal-card-interactive space-y-3 p-6 text-left"
              >
                <span className="inline-flex items-center gap-1 rounded-full border-2 border-(--line) bg-(--rhombus) px-3 py-1 text-xs font-black">
                  <Users size={13} />
                  {t.groupsLabel}
                </span>
                <h2 className="text-2xl font-black">{t.siteCardTitle}</h2>
                <p className="text-sm text-(--text-muted)">{t.siteCardDesc}</p>
              </button>
            </div>
          ) : mode === "bamboozle" ? (
            <section className="brutal-card mx-auto max-w-xl space-y-5 p-8 text-center">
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
              <button
                type="button"
                onClick={() => setMode(null)}
                className="btn-ghost text-xs"
              >
                {t.selectTopicFirst}
              </button>
            </section>
          ) : (
            <section className="brutal-card mx-auto max-w-2xl space-y-5 p-5 sm:p-8">
              <div className="text-center">
                <h2 className="text-xl font-black">{t.siteCardTitle}</h2>
                <p className="mt-1 text-sm text-(--text-muted)">
                  {selectedTopic.title}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-black">
                  <span>{t.teamNameLabel}</span>
                  <input
                    className="modern-input"
                    value={teamNameA}
                    onChange={(event) => setTeamNameA(event.target.value)}
                    placeholder={`${t.teamNamePlaceholder} A`}
                    maxLength={24}
                  />
                </label>
                <label className="space-y-1.5 text-xs font-black">
                  <span>{t.teamNameLabel}</span>
                  <input
                    className="modern-input"
                    value={teamNameB}
                    onChange={(event) => setTeamNameB(event.target.value)}
                    placeholder={`${t.teamNamePlaceholder} B`}
                    maxLength={24}
                  />
                </label>
              </div>

              <fieldset>
                <legend className="mb-2 text-xs font-black">
                  {t.questionCountLabel}
                </legend>
                <div className="flex flex-wrap gap-2">
                  {questionCountChoices.map((count) => (
                    <button
                      key={count}
                      type="button"
                      aria-pressed={questionCount === String(count)}
                      onClick={() => setQuestionCount(String(count))}
                      className={`min-h-11 rounded-xl border-2 border-(--line) px-4 text-sm font-black ${
                        questionCount === String(count)
                          ? "bg-(--block-strong) text-(--bg)"
                          : "bg-(--rhombus) text-(--line)"
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-pressed={questionCount === "all"}
                    onClick={() => setQuestionCount("all")}
                    className={`min-h-11 rounded-xl border-2 border-(--line) px-4 text-sm font-black ${
                      questionCount === "all"
                        ? "bg-(--block-strong) text-(--bg)"
                        : "bg-(--rhombus) text-(--line)"
                    }`}
                  >
                    {t.allQuestions}
                  </button>
                </div>
              </fieldset>

              <label className="block space-y-1.5 text-xs font-black">
                <span>{t.timeoutLabel}</span>
                <select
                  className="modern-input"
                  value={timeoutSeconds}
                  onChange={(event) =>
                    setTimeoutSeconds(Number(event.target.value))
                  }
                >
                  {ANSWER_TIMEOUTS.map((seconds) => (
                    <option key={seconds} value={seconds}>
                      {seconds} {t.secondsShort}
                    </option>
                  ))}
                </select>
              </label>

              {duelError && (
                <p role="alert" className="text-sm font-bold text-(--line)">
                  {duelError}
                </p>
              )}

              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMode(null);
                    setSelectedTopic(null);
                  }}
                  className="btn-ghost"
                >
                  {t.selectTopicFirst}
                </button>
                <button
                  type="button"
                  disabled={loadingDuel}
                  onClick={() => void startSiteDuel()}
                  className="btn-primary"
                >
                  {loadingDuel
                    ? dict.quizFlow.loadingQuestions
                    : t.startDuel}
                </button>
              </div>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
