"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  HelpCircle,
  RotateCcw,
  Trophy,
  Undo2,
  UserMinus,
  X,
} from "lucide-react";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";

const STORAGE_KEY = "top_history_ruchnoy_v1";

interface BracketBlock {
  r1: (string | null)[]; // 12 slots
  r2: (string | null)[]; // 6 slots
  r3: (string | null)[]; // 3 slots
  champion: string | null; // 1 slot
}

interface RuchnoyState {
  started: boolean;
  blocks: BracketBlock[];
  wheelItems: string[];
  losers: string[];
  losersWheel: string[];
  pickedPair: [string, string] | null;
  pickedSingleLoser: string | null;
  secondChanceWinners: string[];
  mode: "main" | "losers";
}

function createEmptyBlock(): BracketBlock {
  return {
    r1: Array(12).fill(null),
    r2: Array(6).fill(null),
    r3: Array(3).fill(null),
    champion: null,
  };
}

function buildInitialState(students: string[]): RuchnoyState {
  const numBlocks = Math.max(1, Math.ceil(students.length / 12));
  const blocks: BracketBlock[] = [];
  for (let b = 0; b < numBlocks; b++) {
    const block = createEmptyBlock();
    for (let i = 0; i < 12; i++) {
      const idx = b * 12 + i;
      if (idx < students.length) {
        block.r1[i] = students[idx];
      }
    }
    // Auto-advance byes when a pair has only 1 student in r1
    for (let p = 0; p < 6; p++) {
      const a = block.r1[p * 2];
      const c = block.r1[p * 2 + 1];
      if (a && !c) {
        block.r2[p] = a;
      }
    }
    blocks.push(block);
  }

  // Wheel only contains students who actually have an opponent in r1 (or all students if teacher spins)
  return {
    started: true,
    blocks,
    wheelItems: [...students],
    losers: [],
    losersWheel: [],
    pickedPair: null,
    pickedSingleLoser: null,
    secondChanceWinners: [],
    mode: "main",
  };
}

function placeWinnerInBracket(blocks: BracketBlock[], winner: string): BracketBlock[] {
  const next = blocks.map((b) => ({
    r1: [...b.r1],
    r2: [...b.r2],
    r3: [...b.r3],
    champion: b.champion,
  }));

  for (const block of next) {
    // Check if winner is in r1 and r2 has an open slot
    const r1Idx = block.r1.indexOf(winner);
    if (r1Idx !== -1) {
      const r2Slot = Math.floor(r1Idx / 2);
      if (!block.r2[r2Slot]) {
        block.r2[r2Slot] = winner;
        return next;
      }
    }
    // Check if winner is in r2 and r3 has an open slot
    const r2Idx = block.r2.indexOf(winner);
    if (r2Idx !== -1) {
      const r3Slot = Math.floor(r2Idx / 2);
      if (!block.r3[r3Slot]) {
        block.r3[r3Slot] = winner;
        return next;
      }
    }
    // Check if winner is in r3 and champion is open
    if (block.r3.includes(winner) && !block.champion) {
      block.champion = winner;
      return next;
    }
    // Otherwise fill first available r2 -> r3 -> champion slot
    const emptyR2 = block.r2.findIndex((x) => !x);
    if (emptyR2 !== -1) {
      block.r2[emptyR2] = winner;
      return next;
    }
    const emptyR3 = block.r3.findIndex((x) => !x);
    if (emptyR3 !== -1) {
      block.r3[emptyR3] = winner;
      return next;
    }
    if (!block.champion) {
      block.champion = winner;
      return next;
    }
  }
  return next;
}

const WHEEL_COLORS = ["#FF5A1F", "#FFFFFF", "#FF8A3D", "#F3F4F6"];

export default function RuchnoyClient() {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const t = dict.league.ruchnoy;

  const [studentCount, setStudentCount] = useState(12);
  const [namesText, setNamesText] = useState("");
  const [state, setState] = useState<RuchnoyState | null>(null);
  const [history, setHistory] = useState<RuchnoyState[]>([]);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [absentInput, setAbsentInput] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setState(JSON.parse(saved));
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!state) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state]);

  const activeWheel = useMemo(() => {
    if (!state) return [];
    return state.mode === "main" ? state.wheelItems : state.losersWheel;
  }, [state]);

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = namesText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const count = Math.max(2, Math.min(60, studentCount));
    const students =
      lines.length >= 2
        ? lines.slice(0, 60)
        : Array.from({ length: count }, (_, i) => String(i + 1));
    setHistory([]);
    setState(buildInitialState(students));
  };

  const pushHistory = (prev: RuchnoyState) => {
    setHistory((h) => [...h.slice(-20), prev]);
  };

  const handleSpin = () => {
    if (!state || spinning || activeWheel.length === 0) return;
    if (state.mode === "main" && state.pickedPair) return;
    if (state.mode === "losers" && state.pickedSingleLoser) return;

    setSpinning(true);
    const extraSpins = 1440 + Math.floor(Math.random() * 720);
    setRotation((r) => r + extraSpins);

    setTimeout(() => {
      setSpinning(false);
      if (state.mode === "main") {
        if (state.wheelItems.length === 1) {
          const solo = state.wheelItems[0];
          pushHistory(state);
          setState({
            ...state,
            blocks: placeWinnerInBracket(state.blocks, solo),
            wheelItems: [],
          });
          return;
        }
        const pool = [...state.wheelItems];
        const idxA = Math.floor(Math.random() * pool.length);
        const a = pool.splice(idxA, 1)[0];
        const idxB = Math.floor(Math.random() * pool.length);
        const b = pool.splice(idxB, 1)[0];
        pushHistory(state);
        setState({
          ...state,
          pickedPair: [a, b],
        });
      } else {
        const idx = Math.floor(Math.random() * state.losersWheel.length);
        const picked = state.losersWheel[idx];
        pushHistory(state);
        setState({
          ...state,
          pickedSingleLoser: picked,
        });
      }
    }, 1100);
  };

  const resolveDuel = (outcome: "A" | "B" | "BOTH_LOST") => {
    if (!state || !state.pickedPair) return;
    pushHistory(state);
    const [a, b] = state.pickedPair;
    const remainingWheel = state.wheelItems.filter((x) => x !== a && x !== b);
    let nextBlocks = state.blocks;
    const nextLosers = [...state.losers];
    const nextLosersWheel = [...state.losersWheel];

    if (outcome === "A") {
      nextBlocks = placeWinnerInBracket(nextBlocks, a);
      nextLosers.push(b);
      nextLosersWheel.push(b);
    } else if (outcome === "B") {
      nextBlocks = placeWinnerInBracket(nextBlocks, b);
      nextLosers.push(a);
      nextLosersWheel.push(a);
    } else {
      nextLosers.push(a, b);
      nextLosersWheel.push(a, b);
    }

    setState({
      ...state,
      blocks: nextBlocks,
      wheelItems: remainingWheel,
      losers: nextLosers,
      losersWheel: nextLosersWheel,
      pickedPair: null,
    });
  };

  const resolveLoserSecondChance = (won: boolean) => {
    if (!state || !state.pickedSingleLoser) return;
    pushHistory(state);
    const picked = state.pickedSingleLoser;
    setState({
      ...state,
      losersWheel: state.losersWheel.filter((x) => x !== picked),
      secondChanceWinners: won
        ? [...state.secondChanceWinners, picked]
        : state.secondChanceWinners,
      pickedSingleLoser: null,
    });
  };

  const handleRemoveAbsent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!state || !absentInput.trim()) return;
    const target = absentInput.trim();
    pushHistory(state);
    setState({
      ...state,
      wheelItems: state.wheelItems.filter((x) => x !== target),
      losersWheel: state.losersWheel.filter((x) => x !== target),
    });
    setAbsentInput("");
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setState(prev);
  };

  const handleReset = () => {
    setState(null);
    setHistory([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  return (
    <div className="site-container max-w-6xl">
      <div className="mb-6 flex items-center justify-between gap-3 flex-wrap">
        <Link href="/league" className="btn-ghost min-h-11 px-4 text-xs">
          <ArrowLeft size={14} />
          <span>{dict.league.backLeagues}</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            className="btn-ghost min-h-11 px-4 text-xs"
          >
            <HelpCircle size={15} />
            <span>{t.howItWorks}</span>
          </button>
          {state && (
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost min-h-11 px-4 text-xs"
            >
              <RotateCcw size={15} />
              <span>{t.resetBtn}</span>
            </button>
          )}
        </div>
      </div>

      {!state ? (
        <form
          onSubmit={handleStart}
          className="brutal-card max-w-xl mx-auto p-6 sm:p-8 space-y-5"
        >
          <h1 className="text-2xl sm:text-3xl font-black text-(--text)">
            {t.setupTitle}
          </h1>

          <div>
            <label className="block text-sm font-extrabold text-(--text) mb-2">
              {t.studentCountLabel}
            </label>
            <input
              type="number"
              min={2}
              max={60}
              value={studentCount}
              onChange={(e) => setStudentCount(Number(e.target.value))}
              className="modern-input"
            />
          </div>

          <div>
            <label className="block text-sm font-extrabold text-(--text) mb-2">
              {t.namesLabel}
            </label>
            <textarea
              rows={4}
              value={namesText}
              onChange={(e) => setNamesText(e.target.value)}
              placeholder={t.namesPlaceholder}
              className="modern-input py-3 h-auto"
            />
          </div>

          <button type="submit" className="btn-primary w-full">
            {t.startTournament}
          </button>
        </form>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[360px_1fr] items-start">
          {/* LEFT: SPIN WHEEL & CONTROLS */}
          <div className="brutal-card p-5 space-y-5">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setState({ ...state, mode: "main" })}
                className={`flex-1 min-h-11 rounded-xl border-2 border-(--border) text-xs font-black ${
                  state.mode === "main"
                    ? "bg-(--accent) text-[#111111]"
                    : "bg-(--bg-muted) text-(--text)"
                }`}
              >
                {t.mainWheel} ({state.wheelItems.length})
              </button>
              <button
                type="button"
                onClick={() => setState({ ...state, mode: "losers" })}
                className={`flex-1 min-h-11 rounded-xl border-2 border-(--border) text-xs font-black ${
                  state.mode === "losers"
                    ? "bg-(--accent) text-[#111111]"
                    : "bg-(--bg-muted) text-(--text)"
                }`}
              >
                {t.losersWheel} ({state.losersWheel.length})
              </button>
            </div>

            {/* Pure SVG Spin Wheel */}
            <div className="relative mx-auto w-64 h-64 flex items-center justify-center">
              {/* Pointer */}
              <div
                className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-10 border-r-10 border-t-16 border-l-transparent border-r-transparent border-t-(--border)"
                aria-hidden="true"
              />
              <svg
                viewBox="0 0 200 200"
                className="w-full h-full drop-shadow-[4px_4px_0_var(--shadow-color)]"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transition: "transform 1.1s cubic-bezier(0.2, 0.8, 0.2, 1)",
                }}
              >
                <circle
                  cx="100"
                  cy="100"
                  r="95"
                  fill="var(--bg-elevated)"
                  stroke="var(--border)"
                  strokeWidth="6"
                />
                {activeWheel.length === 0 ? (
                  <text
                    x="100"
                    y="105"
                    textAnchor="middle"
                    fontSize="14"
                    fontWeight="900"
                    fill="var(--text-muted)"
                  >
                    0
                  </text>
                ) : activeWheel.length === 1 ? (
                  <>
                    <circle cx="100" cy="100" r="89" fill="#FF5A1F" />
                    <text
                      x="100"
                      y="106"
                      textAnchor="middle"
                      fontSize="20"
                      fontWeight="900"
                      fill="#111111"
                    >
                      {activeWheel[0]}
                    </text>
                  </>
                ) : (
                  activeWheel.map((label, idx) => {
                    const count = activeWheel.length;
                    const angle = (2 * Math.PI) / count;
                    const startAngle = idx * angle - Math.PI / 2;
                    const endAngle = startAngle + angle;
                    const x1 = 100 + 90 * Math.cos(startAngle);
                    const y1 = 100 + 90 * Math.sin(startAngle);
                    const x2 = 100 + 90 * Math.cos(endAngle);
                    const y2 = 100 + 90 * Math.sin(endAngle);
                    const largeArc = angle > Math.PI ? 1 : 0;
                    const midAngle = startAngle + angle / 2;
                    const tx = 100 + 62 * Math.cos(midAngle);
                    const ty = 100 + 62 * Math.sin(midAngle);
                    const color = WHEEL_COLORS[idx % WHEEL_COLORS.length];

                    return (
                      <g key={`${label}-${idx}`}>
                        <path
                          d={`M100,100 L${x1},${y1} A90,90 0 ${largeArc},1 ${x2},${y2} Z`}
                          fill={color}
                          stroke="#111111"
                          strokeWidth="2"
                        />
                        <text
                          x={tx}
                          y={ty}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={count > 16 ? "9" : "12"}
                          fontWeight="900"
                          fill="#111111"
                        >
                          {label.slice(0, 6)}
                        </text>
                      </g>
                    );
                  })
                )}
                <circle
                  cx="100"
                  cy="100"
                  r="16"
                  fill="#FFFFFF"
                  stroke="#111111"
                  strokeWidth="4"
                />
              </svg>
            </div>

            <button
              type="button"
              disabled={
                spinning ||
                activeWheel.length === 0 ||
                Boolean(state.pickedPair) ||
                Boolean(state.pickedSingleLoser)
              }
              onClick={handleSpin}
              className="btn-primary w-full"
            >
              {spinning
                ? t.spinning
                : state.mode === "main"
                ? t.spinBtn
                : t.pickOneLoser}
            </button>

            {/* Current Duel Box (Main Mode) */}
            {state.mode === "main" && state.pickedPair && (
              <div className="rounded-2xl border-[3px] border-(--border) bg-(--bg-muted) p-4 space-y-3">
                <p className="text-xs font-black uppercase text-center text-(--text-muted)">
                  {t.duelTitle}
                </p>
                <div className="flex items-center justify-center gap-3 text-lg font-black">
                  <span className="rounded-xl border-2 border-(--border) bg-(--accent) px-4 py-2 text-[#111111]">
                    A: {state.pickedPair[0]}
                  </span>
                  <span>VS</span>
                  <span className="rounded-xl border-2 border-(--border) bg-(--bg-elevated) px-4 py-2 text-(--text)">
                    B: {state.pickedPair[1]}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => resolveDuel("A")}
                    className="min-h-11 rounded-xl border-2 border-(--border) bg-(--accent) text-xs font-black text-[#111111]"
                  >
                    {t.aWon}
                  </button>
                  <button
                    type="button"
                    onClick={() => resolveDuel("B")}
                    className="min-h-11 rounded-xl border-2 border-(--border) bg-(--bg-elevated) text-xs font-black text-(--text)"
                  >
                    {t.bWon}
                  </button>
                  <button
                    type="button"
                    onClick={() => resolveDuel("BOTH_LOST")}
                    className="min-h-11 rounded-xl border-2 border-(--border) bg-(--bg-elevated) text-xs font-black text-(--danger)"
                  >
                    {t.bothLost}
                  </button>
                </div>
              </div>
            )}

            {/* Losers Second Chance Pick */}
            {state.mode === "losers" && state.pickedSingleLoser && (
              <div className="rounded-2xl border-[3px] border-(--border) bg-(--bg-muted) p-4 space-y-3 text-center">
                <div className="text-xl font-black text-(--text)">
                  {state.pickedSingleLoser}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => resolveLoserSecondChance(true)}
                    className="min-h-11 rounded-xl border-2 border-(--border) bg-(--accent) text-xs font-black text-[#111111]"
                  >
                    {t.winnerLabel} ✓
                  </button>
                  <button
                    type="button"
                    onClick={() => resolveLoserSecondChance(false)}
                    className="min-h-11 rounded-xl border-2 border-(--border) bg-(--bg-elevated) text-xs font-black text-(--text)"
                  >
                    {t.close}
                  </button>
                </div>
              </div>
            )}

            {/* Undo & Remove Absent */}
            <div className="space-y-3 pt-2 border-t-2 border-(--border)">
              <button
                type="button"
                disabled={history.length === 0}
                onClick={handleUndo}
                className="btn-ghost w-full min-h-11 text-xs"
              >
                <Undo2 size={14} />
                <span>{t.undoBtn}</span>
              </button>

              <form onSubmit={handleRemoveAbsent} className="flex gap-2">
                <input
                  type="text"
                  value={absentInput}
                  onChange={(e) => setAbsentInput(e.target.value)}
                  placeholder={t.absentLabel}
                  className="modern-input min-h-11 text-xs"
                />
                <button
                  type="submit"
                  className="btn-ghost min-h-11 px-3 text-xs shrink-0"
                  title={t.removeBtn}
                >
                  <UserMinus size={15} />
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT: 12-6-3-1 TREE BRACKET */}
          <div className="space-y-6">
            {state.blocks.map((block, bIdx) => (
              <div key={bIdx} className="brutal-card p-5 overflow-x-auto">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-black uppercase tracking-wider text-(--text-muted)">
                    {t.blockLabel} #{bIdx + 1}
                  </h2>
                  {block.champion && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-(--border) bg-(--accent) px-3 py-1 text-xs font-black text-[#111111]">
                      <Trophy size={14} />
                      {t.champion}: {block.champion}
                    </span>
                  )}
                </div>

                {/* 12 -> 6 -> 3 -> 1 Tree Layout */}
                <div className="min-w-[680px] space-y-5">
                  {/* Top: 1 Champion */}
                  <div className="flex justify-center">
                    <div className="w-44 h-12 rounded-xl border-[3px] border-(--border) bg-(--accent) text-[#111111] flex items-center justify-center font-black text-sm">
                      {block.champion ? `🏆 ${block.champion}` : t.champion}
                    </div>
                  </div>

                  {/* Connector SVG 1 -> 3 */}
                  <svg viewBox="0 0 600 28" className="w-full h-7" aria-hidden="true">
                    <path
                      d="M300 0 C300 18, 100 6, 100 28 M300 0 L300 28 M300 0 C300 18, 500 6, 500 28"
                      fill="none"
                      stroke="var(--border)"
                      strokeWidth="2.5"
                    />
                  </svg>

                  {/* Row 2: 3 Boxes */}
                  <div className="grid grid-cols-3 gap-6">
                    {block.r3.map((cell, i) => (
                      <div
                        key={i}
                        className="h-11 rounded-xl border-[2.5px] border-(--border) bg-(--bg-muted) flex items-center justify-center font-extrabold text-sm"
                      >
                        {cell || "—"}
                      </div>
                    ))}
                  </div>

                  {/* Connector SVG 3 -> 6 */}
                  <svg viewBox="0 0 600 24" className="w-full h-6" aria-hidden="true">
                    {[100, 300, 500].map((cx) => (
                      <path
                        key={cx}
                        d={`M${cx} 0 L${cx - 50} 24 M${cx} 0 L${cx + 50} 24`}
                        fill="none"
                        stroke="var(--border)"
                        strokeWidth="2"
                      />
                    ))}
                  </svg>

                  {/* Row 3: 6 Boxes */}
                  <div className="grid grid-cols-6 gap-3">
                    {block.r2.map((cell, i) => (
                      <div
                        key={i}
                        className="h-10 rounded-xl border-2 border-(--border) bg-(--bg-muted) flex items-center justify-center font-extrabold text-xs"
                      >
                        {cell || "—"}
                      </div>
                    ))}
                  </div>

                  {/* Connector SVG 6 -> 12 */}
                  <svg viewBox="0 0 600 22" className="w-full h-5" aria-hidden="true">
                    {[50, 150, 250, 350, 450, 550].map((cx) => (
                      <path
                        key={cx}
                        d={`M${cx} 0 L${cx - 24} 22 M${cx} 0 L${cx + 24} 22`}
                        fill="none"
                        stroke="var(--border)"
                        strokeWidth="2"
                      />
                    ))}
                  </svg>

                  {/* Bottom Row: 12 Boxes */}
                  <div className="grid grid-cols-12 gap-1.5">
                    {block.r1.map((cell, i) => (
                      <div
                        key={i}
                        className="h-10 rounded-lg border-2 border-(--border) bg-(--bg-elevated) flex items-center justify-center font-black text-xs px-1 truncate"
                        title={cell || ""}
                      >
                        {cell || "—"}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}

            {/* Losers & Second-Chance List */}
            {state.losers.length > 0 && (
              <div className="brutal-card p-5 space-y-3">
                <h3 className="text-sm font-black text-(--text)">
                  {t.losersList} ({state.losers.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {state.losers.map((item, idx) => (
                    <span
                      key={`${item}-${idx}`}
                      className="rounded-lg border-2 border-(--border) bg-(--bg-muted) px-3 py-1 text-xs font-extrabold"
                    >
                      {item}
                    </span>
                  ))}
                </div>
                {state.secondChanceWinners.length > 0 && (
                  <div className="pt-2 border-t-2 border-(--border)">
                    <p className="text-xs font-black text-(--success) mb-1.5">
                      {t.secondChanceWinner}:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {state.secondChanceWinners.map((w, i) => (
                        <span
                          key={i}
                          className="rounded-lg border-2 border-(--border) bg-(--accent) px-3 py-1 text-xs font-black text-[#111111]"
                        >
                          ★ {w}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* How does it work Modal */}
      {rulesOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="brutal-card max-w-md w-full p-6 space-y-4 relative animate-fade-in">
            <button
              type="button"
              onClick={() => setRulesOpen(false)}
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl border-2 border-(--border) bg-(--bg-muted)"
            >
              <X size={18} />
            </button>
            <h2 className="text-xl font-black text-(--text)">{t.rulesTitle}</h2>
            <ul className="space-y-2.5 text-sm font-semibold text-(--text-muted)">
              {t.rulesSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setRulesOpen(false)}
              className="btn-primary w-full"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
