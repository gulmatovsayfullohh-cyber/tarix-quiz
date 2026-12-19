"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, HelpCircle, RotateCcw, Trophy, X } from "lucide-react";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";

type Match = { a: string | null; b: string | null };
type Stats = { played: number; wins: number; losses: number };

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function nextPowerOfTwo(value: number) {
  return value <= 1 ? 1 : 2 ** Math.ceil(Math.log2(value));
}

export default function RuchnoyClient() {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const uz = lang === "uz";
  const ru = lang === "ru";

  const [names, setNames] = useState("");
  const [count, setCount] = useState(12);
  const [participants, setParticipants] = useState<string[]>([]);
  const [pairs, setPairs] = useState<[string, string][]>([]);
  const [losers, setLosers] = useState<string[]>([]);
  const [duelIndex, setDuelIndex] = useState(0);
  const [questionCount, setQuestionCount] = useState(1);
  const [stats, setStats] = useState<Record<string, Stats>>({});
  const [rounds, setRounds] = useState<Match[][]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<"draw" | "bracket" | "duel" | "table">("draw");
  const [helpOpen, setHelpOpen] = useState(false);
  const [champion, setChampion] = useState<string | null>(null);
  const [fitToWidth, setFitToWidth] = useState(false);

  useEffect(() => {
    const confirmLeave = (event: BeforeUnloadEvent) => {
      if (!participants.length) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", confirmLeave);
    return () => window.removeEventListener("beforeunload", confirmLeave);
  }, [participants.length]);

  const liveCount = useMemo(() => {
    const typed = names.split(/\r?\n/).map((name) => name.trim()).filter(Boolean);
    return typed.length || (count > 0 ? count : 0);
  }, [names, count]);

  const createSession = () => {
    let list = names.split(/\r?\n/).map((name) => name.trim()).filter(Boolean);
    if (!list.length) list = Array.from({ length: Math.max(2, count) }, (_, index) => String(index + 1));
    list = shuffle(list);
    if (!list.length) return;

    const slots = nextPowerOfTwo(list.length);
    const seeded: Array<string | null> = [...list, ...Array(slots - list.length).fill(null)];
    const first: Match[] = [];
    for (let i = 0; i < seeded.length; i += 2) first.push({ a: seeded[i] ?? null, b: seeded[i + 1] ?? null });
    const generated: Match[][] = [first];
    const roundCount = Math.ceil(Math.log2(slots));
    for (let round = 1; round < roundCount; round += 1) {
      generated.push(Array.from({ length: slots / 2 ** (round + 1) }, () => ({ a: null, b: null })));
    }

    first.forEach((match, index) => {
      const bye = match.a && !match.b ? match.a : !match.a && match.b ? match.b : null;
      if (bye && generated[1]) {
        generated[1][Math.floor(index / 2)][index % 2 === 0 ? "a" : "b"] = bye;
      }
    });

    setParticipants(list);
    setPairs(first.filter((match) => match.a && match.b).map((match) => [match.a as string, match.b as string]));
    setLosers([]);
    setDuelIndex(0);
    setQuestionCount(1);
    setStats(Object.fromEntries(list.map((name) => [name, { played: 0, wins: 0, losses: 0 }])));
    setRounds(generated);
    setChampion(null);
    setSelected(null);
    setTab("bracket");
  };

  const resetSession = () => {
    setParticipants([]); setPairs([]); setLosers([]); setStats({});
    setRounds([]); setNames(""); setCount(12); setSelected(null); setChampion(null);
    setDuelIndex(0); setQuestionCount(1); setTab("draw");
  };

  const advanceSelected = () => {
    if (!selected) return;
    setRounds((current) => {
      const next = current.map((round) => round.map((match) => ({ ...match })));
      let fromRound = -1;
      let fromMatch = -1;
      for (let r = 0; r < next.length; r += 1) {
        for (let m = 0; m < next[r].length; m += 1) {
          if (next[r][m].a === selected || next[r][m].b === selected) {
            fromRound = r; fromMatch = m;
            r = next.length; break;
          }
        }
      }
      if (fromRound < 0 || fromRound >= next.length - 1) return current;
      const targetMatch = Math.floor(fromMatch / 2);
      const slot = fromMatch % 2 === 0 ? "a" : "b";
      next[fromRound + 1][targetMatch][slot] = selected;
      if (fromRound + 1 === next.length - 1) {
        const finalMatch = next[fromRound + 1][targetMatch];
        if (finalMatch.a && finalMatch.b) setChampion(selected);
        else if ((finalMatch.a || finalMatch.b) === selected) setChampion(selected);
      }
      setSelected(null);
      return next;
    });
  };

  const finishDuel = (result: "a" | "b" | "none") => {
    const pair = pairs[duelIndex];
    if (!pair) return;
    const [a, b] = pair;
    setStats((old) => {
      const copy = { ...old };
      if (result === "none") {
        copy[a] = { ...copy[a], played: copy[a].played + 1, losses: copy[a].losses + 1 };
        copy[b] = { ...copy[b], played: copy[b].played + 1, losses: copy[b].losses + 1 };
      } else {
        const winner = result === "a" ? a : b;
        const loser = result === "a" ? b : a;
        copy[winner] = { ...copy[winner], played: copy[winner].played + 1, wins: copy[winner].wins + 1 };
        copy[loser] = { ...copy[loser], played: copy[loser].played + 1, losses: copy[loser].losses + 1 };
      }
      return copy;
    });
    if (result === "none") setLosers((old) => [...new Set([...old, a, b])]);
    else setLosers((old) => [...new Set([...old, result === "a" ? b : a])]);
    setDuelIndex((index) => index + 1);
    setQuestionCount(1);
  };

  const redrawLosers = () => {
    const shuffled = shuffle(losers);
    setPairs(Array.from({ length: Math.floor(shuffled.length / 2) }, (_, index) =>
      [shuffled[index * 2], shuffled[index * 2 + 1]] as [string, string]
    ));
    setDuelIndex(0);
  };

  const rows = useMemo(() => participants.map((name, index) => {
    const value = stats[name] ?? { played: 0, wins: 0, losses: 0 };
    const status = losers.includes(name)
      ? (uz ? "Chiqib ketdi" : ru ? "Выбыл" : "Eliminated")
      : champion === name
        ? (uz ? "Chempion" : ru ? "Чемпион" : "Champion")
        : (uz ? "O'yinda" : ru ? "В игре" : "In play");
    return { name, rank: index + 1, ...value, score: value.wins * 3, status };
  }), [participants, stats, losers, uz, ru]);

  const livePair = pairs[duelIndex];
  const labels = {
    draw: uz ? "Qura" : ru ? "Жеребьевка" : "Draw",
    bracket: uz ? "Setka" : ru ? "Сетка" : "Bracket",
    duel: "Duel",
    table: uz ? "Jadval" : ru ? "Таблица" : "Table",
  };

  return (
    <div className="site-container max-w-6xl">
      <h1 className="mb-5 text-3xl sm:text-4xl font-black">
        {uz ? "Ruchnoy liga" : ru ? "Ручная лига" : "Ruchnoy League"}
      </h1>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/league" className="btn-ghost min-h-11 px-4 text-sm"><ArrowLeft size={16} />{dict.league.backLeagues}</Link>
        <div className="flex gap-2">
          <button type="button" className="btn-ghost min-h-11 px-4 text-sm" onClick={() => setHelpOpen(true)}>
            <HelpCircle size={16} />{uz ? "Qanday ishlaydi?" : ru ? "Как это работает?" : "How it works"}
          </button>
          <button type="button" className="btn-ghost min-h-11 px-4 text-sm" onClick={resetSession}>
            <RotateCcw size={16} />{uz ? "Yangi seans" : ru ? "Новая сессия" : "New session"}
          </button>
        </div>
      </div>

      <aside className="mb-6 rounded-[18px] border-2 border-(--line) bg-(--block) p-5 shadow-[4px_4px_0_var(--line)]">
        <span className="rounded-full border-2 border-(--line) px-3 py-1 text-xs font-black">2 Groups</span>
        <h2 className="mt-3 text-xl">{uz ? "Saytimizning o'zida" : ru ? "На нашем сайте" : "On our site"}</h2>
        <p className="mt-2">{uz ? "Bitta proyektorda 2 guruhga bo'linib bellashing." : ru ? "Разделитесь на 2 группы и соревнуйтесь на одном проекторе." : "Split into 2 groups and compete on one projector."}</p>
      </aside>

      <nav className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Ruchnoy steps">
        {(["draw", "bracket", "duel", "table"] as const).map((item) => (
          <button key={item} type="button" onClick={() => setTab(item)} className={`min-h-12 rounded-[14px] border-2 border-(--line) px-3 font-black shadow-[3px_3px_0_var(--line)] ${tab === item ? "bg-(--block-strong) text-white" : "bg-(--block) text-(--line)"}`}>
            {labels[item]}
          </button>
        ))}
      </nav>

      {tab === "draw" && (
        <section className="brutal-card mt-6 p-5 sm:p-7">
          <div className="grid gap-5 md:grid-cols-2">
            <label className="font-black">{uz ? "Ismlar (har qatorda bitta)" : ru ? "Имена (по одному в строке)" : "Names (one per line)"}
              <textarea rows={7} value={names} onChange={(event) => setNames(event.target.value)} className="modern-input mt-2 h-auto py-3" />
            </label>
            <label className="font-black">{uz ? "Yoki ishtirokchilar soni" : ru ? "Или количество участников" : "Or participant count"}
              <input type="number" min={2} max={256} value={count} onChange={(event) => setCount(Number(event.target.value))} className="modern-input mt-2" />
            </label>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <span className="rounded-full border-2 border-(--line) bg-(--rhombus) px-4 py-2 text-sm font-black">{liveCount} {uz ? "ishtirokchi" : ru ? "участников" : "participants"}</span>
            <button type="button" onClick={createSession} className="btn-primary" style={{ background: "var(--start)", color: "var(--line)" }}>
              {uz ? "Qura tashlash" : ru ? "Провести жеребьевку" : "Draw"}
            </button>
          </div>
        </section>
      )}

      {tab === "bracket" && (
        <section className="brutal-card mt-6 p-4 sm:p-6">
          {!rounds.length ? (
            <p className="font-bold">{uz ? "Avval ishtirokchilarni kiriting." : ru ? "Сначала добавьте участников." : "Add participants first."}</p>
          ) : (
            <>
              <div className="mb-5 flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap gap-2">
                  {rounds.flatMap((round, r) => round.flatMap((match, m) =>
                    [match.a, match.b].filter((name): name is string => Boolean(name)).map((name) => (
                      <button key={`${r}-${m}-${name}`} type="button" onClick={() => setSelected(name)} className={`min-h-11 rounded-xl border-2 border-(--line) px-3 font-black ${selected === name ? "bg-(--start)" : "bg-(--block)"}`}>{name}</button>
                    ))
                  ))}
                </div>
                <button type="button" disabled={!selected} onClick={advanceSelected} className="btn-primary">
                  {uz ? "Keyingi bosqichga o'tkazish" : ru ? "Перевести в следующий раунд" : "Advance"}
                </button>
              </div>
                      <div className="flex justify-end mb-3 no-print">
                        <button type="button" className="btn-ghost" onClick={() => setFitToWidth((value) => !value)}>
                          {fitToWidth ? "100%" : (uz ? "Ekranga sig'dirish" : ru ? "По ширине" : "Fit to width")}
                        </button>
                      </div>
                      <div className="overflow-x-auto pb-4">
                        <div className={`flex items-center gap-8 ${fitToWidth ? "w-full min-w-0" : "min-w-max"}`}>
                  {rounds.map((round, roundIndex) => (
                    <div key={roundIndex} className="flex min-h-44 flex-col justify-around gap-5" style={{ minHeight: `${Math.max(round.length * 92, 180)}px` }}>
                      <strong className="text-center">{uz ? `${roundIndex + 1}-tur` : ru ? `${roundIndex + 1}-й тур` : `Round ${roundIndex + 1}`}</strong>
                      {round.map((match, matchIndex) => (
                        <div key={matchIndex} className="w-44 rounded-[14px] border-2 border-(--line) bg-(--block) p-3 shadow-[3px_3px_0_var(--line)]">
                          <button type="button" onClick={() => match.a && setSelected(match.a)} className="block w-full text-left font-black">{match.a || "—"}</button>
                          <hr className="my-2 border-(--line)" />
                          <button type="button" onClick={() => match.b && setSelected(match.b)} className="block w-full text-left font-black">{match.b || "—"}</button>
                        </div>
                      ))}
                    </div>
                  ))}
                  <div className="w-44 rounded-[14px] border-2 border-(--line) bg-(--start) p-4 text-center font-black">
                    <Trophy className="mx-auto mb-2" size={24} />
                    {champion || rounds.at(-1)?.[0]?.a || (uz ? "Chempion" : ru ? "Чемпион" : "Champion")}
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {tab === "duel" && (
        <section className="brutal-card mt-6 p-5 text-center sm:p-7">
          {livePair ? (
            <>
              <span className="rounded-full border-2 border-(--line) bg-(--rhombus) px-3 py-1 text-sm font-black">{uz ? "Savol" : ru ? "Вопрос" : "Question"} {questionCount}/3</span>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-[14px] border-2 border-(--line) bg-(--block) p-8 text-2xl font-black">A · {livePair[0]}</div>
                <div className="rounded-[14px] border-2 border-(--line) bg-(--block) p-8 text-2xl font-black">B · {livePair[1]}</div>
              </div>
              <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
                <button type="button" className="btn-primary" onClick={() => finishDuel("a")}>A {uz ? "yutdi" : ru ? "выиграл" : "won"}</button>
                <button type="button" className="btn-primary" onClick={() => finishDuel("b")}>B {uz ? "yutdi" : ru ? "выиграл" : "won"}</button>
                <button type="button" className="btn-ghost" onClick={() => finishDuel("none")}>{uz ? "Ikkalasi ham yutqazdi" : ru ? "Оба проиграли" : "Both lost"}</button>
              </div>
              {questionCount < 3 && <button type="button" className="btn-ghost mt-4" onClick={() => setQuestionCount((value) => value + 1)}>{questionCount}/3</button>}
            </>
          ) : <p className="font-bold">{uz ? "Joriy juftlik tugadi." : ru ? "Текущие пары завершены." : "Current pairs are complete."}</p>}
          {losers.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <span className="font-black">{uz ? "Yutqazganlar:" : ru ? "Проигравшие:" : "Losers:"} {losers.join(", ")}</span>
              <button type="button" className="btn-ghost" onClick={redrawLosers}>{uz ? "Yutqazganlarni qayta qur'a qiling" : ru ? "Перепровести проигравших" : "Redraw losers"}</button>
            </div>
          )}
        </section>
      )}

      {tab === "table" && (
        <section className="brutal-card mt-6 overflow-x-auto p-4">
          <div className="mb-4 flex justify-end no-print">
            <button type="button" className="btn-primary" onClick={() => window.print()}>{uz ? "PDF yuklab olish" : ru ? "Скачать PDF" : "Download PDF"}</button>
          </div>
          <table className="w-full min-w-[700px] border-collapse text-left">
            <thead><tr>{["#", uz ? "Ishtirokchi" : ru ? "Участник" : "Participant", uz ? "O'ynadi" : ru ? "Игр" : "Played", uz ? "G'alaba" : ru ? "Победы" : "Wins", uz ? "Mag'lubiyat" : ru ? "Поражения" : "Losses", "Score", "Status"].map((head) => <th key={head} className="border-b-2 border-(--line) p-3">{head}</th>)}</tr></thead>
            <tbody>{rows.map((row) => (
              <tr key={row.name}><td className="border-b border-(--line) p-3">{row.rank}</td><td className="border-b border-(--line) p-3 font-black">{row.name}</td><td className="border-b border-(--line) p-3">{row.played}</td><td className="border-b border-(--line) p-3">{row.wins}</td><td className="border-b border-(--line) p-3">{row.losses}</td><td className="border-b border-(--line) p-3">{row.score}</td><td className="border-b border-(--line) p-3">{row.status}</td></tr>
            ))}</tbody>
          </table>
          {rounds.length > 0 && (
            <div className="mt-8 border-t-2 border-(--line) pt-5">
              <h2 className="mb-4 text-xl">{uz ? "Setka" : ru ? "Сетка" : "Bracket"}</h2>
              <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${rounds.length + 1}, minmax(150px, 1fr))` }}>
                {rounds.map((round, roundIndex) => (
                  <div key={roundIndex}>
                    <strong>{uz ? `${roundIndex + 1}-tur` : ru ? `${roundIndex + 1}-й тур` : `Round ${roundIndex + 1}`}</strong>
                    {round.map((match, matchIndex) => (
                      <div key={matchIndex} className="mt-2 rounded-xl border-2 border-(--line) p-2">
                        <div>{match.a || "—"}</div><div>{match.b || "—"}</div>
                      </div>
                    ))}
                  </div>
                ))}
                <div>
                  <strong>{uz ? "Chempion" : ru ? "Чемпион" : "Champion"}</strong>
                  <div className="mt-2 rounded-xl border-2 border-(--line) bg-(--start) p-3 font-black">{champion || "—"}</div>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {helpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-(--line)/60 p-4" role="dialog" aria-modal="true">
          <div className="brutal-card max-w-md p-6">
            <button type="button" onClick={() => setHelpOpen(false)} className="float-right flex h-10 w-10 items-center justify-center rounded-xl border-2 border-(--line) bg-(--block)" aria-label="Close"><X size={18} /></button>
            <h2 className="text-xl">{uz ? "Qanday ishlaydi?" : ru ? "Как это работает?" : "How it works"}</h2>
            <ol className="mt-4 grid list-decimal gap-2 pl-5 text-sm">
              {(uz ? ["Ismlar yoki son kiriting.", "Qura tashlang.", "Setka yoki Duelda g'olibni tanlang.", "Jadvalni kuzating va PDF saqlang."]
                : ru ? ["Введите имена или количество.", "Проведите жеребьевку.", "Выберите победителя в сетке или дуэли.", "Следите за таблицей и сохраните PDF."]
                : ["Enter names or a participant count.", "Draw the pairs.", "Advance the winner in bracket or duel.", "Follow the table and save PDF."]).map((step) => <li key={step}>{step}</li>)}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
