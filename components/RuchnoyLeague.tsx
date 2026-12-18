"use client";

import { useEffect, useMemo, useState } from "react";
import { useSettingsStore } from "@/lib/settings-store";

type Stats = { played: number; wins: number; losses: number };
type Match = { a: string | null; b: string | null };

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function nextPowerOfTwo(n: number) {
  return n <= 1 ? 1 : 2 ** Math.ceil(Math.log2(n));
}

export default function RuchnoyLeague() {
  const { lang } = useSettingsStore();
  const uz = lang === "uz";
  const [input, setInput] = useState("");
  const [countInput, setCountInput] = useState("");
  const [participants, setParticipants] = useState<string[]>([]);
  const [pairs, setPairs] = useState<[string, string][]>([]);
  const [losers, setLosers] = useState<string[]>([]);
  const [duelIndex, setDuelIndex] = useState(0);
  const [questionCount, setQuestionCount] = useState(1);
  const [stats, setStats] = useState<Record<string, Stats>>({});
  const [rounds, setRounds] = useState<Match[][]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<"draw" | "bracket" | "duel" | "table">("draw");
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (participants.length) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [participants.length]);

  const createSession = () => {
    let names = input.split(/\r?\n/).map((name) => name.trim()).filter(Boolean);
    const numericCount = Number.parseInt(countInput, 10);
    if (!names.length && Number.isFinite(numericCount) && numericCount > 0) {
      names = Array.from({ length: numericCount }, (_, i) => String(i + 1));
    }
    names = shuffle(names);
    if (!names.length) return;
    const size = nextPowerOfTwo(names.length);
    const seeded: Array<string | null> = [...names, ...Array(size - names.length).fill(null)];
    const first: Match[] = [];
    for (let i = 0; i < seeded.length; i += 2) first.push({ a: seeded[i] ?? null, b: seeded[i + 1] ?? null });
    const generated: Match[][] = [first];
    let roundCount = Math.ceil(Math.log2(size));
    for (let r = 1; r < roundCount; r += 1) {
      generated.push(Array.from({ length: size / 2 ** (r + 1) }, () => ({ a: null, b: null })));
    }
    first.forEach((match, index) => {
      const bye = match.a && !match.b ? match.a : !match.a && match.b ? match.b : null;
      if (bye && generated[1]) {
        const target = Math.floor(index / 2);
        const slot = index % 2 === 0 ? "a" : "b";
        generated[1][target][slot] = bye;
      }
    });
    const pairList: [string, string][] = [];
    first.forEach((match) => {
      if (match.a && match.b) pairList.push([match.a, match.b]);
    });
    setParticipants(names);
    setPairs(pairList);
    setRounds(generated);
    setLosers([]);
    setStats(Object.fromEntries(names.map((name) => [name, { played: 0, wins: 0, losses: 0 }])));
    setDuelIndex(0);
    setQuestionCount(1);
    setSelected(null);
    setTab("bracket");
  };

  const newSession = () => {
    setParticipants([]); setPairs([]); setLosers([]); setStats({});
    setRounds([]); setInput(""); setCountInput(""); setSelected(null);
    setTab("draw");
  };

  const advance = () => {
    if (!selected) return;
    setRounds((current) => {
      const next = current.map((round) => round.map((match) => ({ ...match })));
      let sourceRound = -1;
      let sourceMatch = -1;
      nextLoop:
      for (let r = 0; r < next.length; r += 1) {
        for (let m = 0; m < next[r].length; m += 1) {
          if (next[r][m].a === selected || next[r][m].b === selected) {
            sourceRound = r; sourceMatch = m; break nextLoop;
          }
        }
      }
      if (sourceRound < 0) return current;
      if (sourceRound === next.length - 1) return current;
      const targetMatch = Math.floor(sourceMatch / 2);
      const targetSlot = sourceMatch % 2 === 0 ? "a" : "b";
      next[sourceRound + 1][targetMatch][targetSlot] = selected;
      setSelected(null);
      return next;
    });
  };

  const finishDuel = (result: "a" | "b" | "none") => {
    const current = pairs[duelIndex];
    if (!current) return;
    const [a, b] = current;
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
    setDuelIndex((old) => old + 1);
    setQuestionCount(1);
  };

  const randomizeLosers = () => {
    const shuffled = shuffle(losers);
    setPairs(shuffled.length ? Array.from({ length: Math.floor(shuffled.length / 2) }, (_, i) => [shuffled[i * 2], shuffled[i * 2 + 1] as string] as [string, string]) : []);
    setDuelIndex(0);
  };

  const tableRows = useMemo(() => participants.map((name, index) => {
    const value = stats[name] ?? { played: 0, wins: 0, losses: 0 };
    const status = losers.includes(name) ? (uz ? "Chiqib ketdi" : "Р’С‹Р±С‹Р»") : name === participants[0] ? (uz ? "Chempion" : "Р§РµРјРїРёРѕРЅ") : (uz ? "O'yinda" : "Р’ РёРіСЂРµ");
    return { name, rank: index + 1, ...value, score: value.wins * 3, status };
  }), [participants, stats, losers, uz]);

  const livePair = pairs[duelIndex];

  return (
    <main className="section-space">
      <div className="site-container">
        <aside className="mb-6 rounded-[18px] border-2 border-(--line) bg-(--block) p-5 shadow-[4px_4px_0_var(--line)]">
          <span className="comic-badge">{uz ? "2 guruh" : lang === "ru" ? "2 группы" : "2 Groups"}</span>
          <h2 className="mt-3 text-xl">{uz ? "Saytimizning o'zida" : lang === "ru" ? "На нашем сайте" : "On our site"}</h2>
          <p className="mt-2">
            {uz
              ? "Bitta proyektorda 2 guruhga bo'linib bellashing."
              : lang === "ru"
                ? "Разделитесь на 2 группы и соревнуйтесь на одном проекторе."
                : "Split into 2 groups and compete on one projector."}
          </p>
        </aside>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl text-(--line)">{uz ? "Qo'l liga" : "Р СѓС‡РЅР°СЏ Р»РёРіР°"}</h1>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost" onClick={() => setHelp((value) => !value)}>
              {uz ? "Qanday ishlaydi?" : "РљР°Рє СЌС‚Рѕ СЂР°Р±РѕС‚Р°РµС‚?"}
            </button>
            <button type="button" className="btn-ghost" onClick={newSession}>{uz ? "Yangi seans" : "РќРѕРІР°СЏ СЃРµСЃСЃРёСЏ"}</button>
          </div>
        </div>

        {help && (
          <div className="comic-panel mt-5 p-5">
            <ol className="grid gap-2 pl-5">
              {uz
                ? ["Ismlar yoki son kiriting.", "Qura tashlang.", "Setka yoki Duelda g'olibni tanlang.", "Jadvalni kuzating va PDF saqlang."]
                : ["Р’РІРµРґРёС‚Рµ РёРјРµРЅР° РёР»Рё РєРѕР»РёС‡РµСЃС‚РІРѕ.", "РџСЂРѕРІРµРґРёС‚Рµ Р¶РµСЂРµР±СЊРµРІРєСѓ.", "Р’С‹Р±РµСЂРёС‚Рµ РїРѕР±РµРґРёС‚РµР»СЏ РІ СЃРµС‚РєРµ РёР»Рё РґСѓСЌР»Рё.", "РЎР»РµРґРёС‚Рµ Р·Р° С‚Р°Р±Р»РёС†РµР№ Рё СЃРѕС…СЂР°РЅРёС‚Рµ PDF."]
                .map((text) => <li key={text}>{text}</li>)}
            </ol>
          </div>
        )}

        <nav className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Liga bo'limlari">
          {(["draw", "bracket", "duel", "table"] as const).map((name) => (
            <button key={name} type="button" onClick={() => setTab(name)} className={tab === name ? "comic-button" : "btn-ghost"}>
              {name === "draw" ? "Qura" : name === "bracket" ? "Setka" : name === "duel" ? "Duel" : "Jadval"}
            </button>
          ))}
        </nav>

        {tab === "draw" && (
          <section className="comic-panel mt-6 p-6">
            <div className="grid gap-5 md:grid-cols-2">
              <label className="font-black">
                {uz ? "Ismlar (har qatorda bitta)" : "РРјРµРЅР° (РїРѕ РѕРґРЅРѕРјСѓ РІ СЃС‚СЂРѕРєРµ)"}
                <textarea className="modern-input mt-2 min-h-40 resize-y" value={input} onChange={(event) => setInput(event.target.value)} />
              </label>
              <label className="font-black">
                {uz ? "Yoki o'quvchilar soni" : "РР»Рё РєРѕР»РёС‡РµСЃС‚РІРѕ СѓС‡Р°СЃС‚РЅРёРєРѕРІ"}
                <input className="modern-input mt-2" type="number" min="2" max="256" value={countInput} onChange={(event) => setCountInput(event.target.value)} />
              </label>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="comic-badge">{input.split(/\r?\n/).filter((name) => name.trim()).length} {uz ? "ishtirokchi" : "СѓС‡Р°СЃС‚РЅРёРєРѕРІ"}</span>
              <button type="button" className="btn-primary" onClick={createSession}>{uz ? "Qura tashlash" : "РџСЂРѕРІРµСЃС‚Рё Р¶РµСЂРµР±СЊРµРІРєСѓ"}</button>
            </div>
          </section>
        )}

        {tab === "bracket" && (
          <section className="comic-panel mt-6 p-4 sm:p-6">
            {rounds.length ? (
              <>
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <div className="flex flex-wrap gap-2">
                    {rounds.flatMap((round, r) => round.flatMap((match, m) =>
                      [match.a, match.b].filter(Boolean).map((name) => (
                        <button key={`${r}-${m}-${name}`} type="button" onClick={() => setSelected(name)} className={selected === name ? "btn-primary" : "btn-ghost"}>
                          {name}
                        </button>
                      ))
                    ))}
                  </div>
                  <button type="button" disabled={!selected} className="btn-primary" onClick={advance}>{uz ? "Keyingi bosqichga o'tkazish" : "РџРµСЂРµРІРµСЃС‚Рё РІ СЃР»РµРґСѓСЋС‰РёР№ СЂР°СѓРЅРґ"}</button>
                </div>
                <div className="overflow-x-auto pb-4">
                  <div className="flex min-w-max items-center gap-8">
                    {rounds.map((round, roundIndex) => (
                      <div key={roundIndex} className="flex flex-col justify-around gap-5" style={{ minHeight: `${Math.max(round.length * 92, 180)}px` }}>
                        <strong className="text-center">{uz ? `${roundIndex + 1}-tur` : `${roundIndex + 1}-Р№ С‚СѓСЂ`}</strong>
                        {round.map((match, matchIndex) => (
                          <div key={matchIndex} className="w-44 rounded-xl border-2 border-(--line) bg-(--rhombus) p-3 shadow-[3px_3px_0_var(--line)]">
                            <button type="button" onClick={() => match.a && setSelected(match.a)} className="block w-full text-left font-black">{match.a || "вЂ”"}</button>
                            <hr className="my-2 border-(--line)" />
                            <button type="button" onClick={() => match.b && setSelected(match.b)} className="block w-full text-left font-black">{match.b || "вЂ”"}</button>
                          </div>
                        ))}
                      </div>
                    ))}
                    <div className="w-44 rounded-xl border-2 border-(--line) bg-(--start) p-4 text-center font-black">
                      рџЏ† {rounds.at(-1)?.[0]?.a && !rounds.at(-1)?.[0]?.b
                        ? rounds.at(-1)?.[0]?.a
                        : uz ? "Chempion" : "Р§РµРјРїРёРѕРЅ"}
                    </div>
                  </div>
                </div>
              </>
            ) : <p>{uz ? "Avval ishtirokchilarni Qura bo'limida kiriting." : "РЎРЅР°С‡Р°Р»Р° РґРѕР±Р°РІСЊС‚Рµ СѓС‡Р°СЃС‚РЅРёРєРѕРІ РІ СЂР°Р·РґРµР»Рµ В«QuraВ»."}</p>}
          </section>
        )}

        {tab === "duel" && (
          <section className="comic-panel mt-6 p-6 text-center">
            {livePair ? (
              <>
                <p className="comic-badge">{uz ? "Savol" : "Р’РѕРїСЂРѕСЃ"} {questionCount}/3</p>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border-2 border-(--line) bg-(--block) p-8 text-2xl font-black">{livePair[0]}</div>
                  <div className="rounded-2xl border-2 border-(--line) bg-(--block) p-8 text-2xl font-black">{livePair[1]}</div>
                </div>
                <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
                  <button type="button" className="btn-primary" onClick={() => finishDuel("a")}>{livePair[0]} {uz ? "yutdi" : "РїРѕР±РµРґРёР»"}</button>
                  <button type="button" className="btn-primary" onClick={() => finishDuel("b")}>{livePair[1]} {uz ? "yutdi" : "РїРѕР±РµРґРёР»"}</button>
                  <button type="button" className="btn-ghost" onClick={() => finishDuel("none")}>{uz ? "Ikkalasi ham yutqazdi" : "РћР±Р° РїСЂРѕРёРіСЂР°Р»Рё"}</button>
                </div>
                {questionCount < 3 && <button type="button" className="mt-4 btn-ghost" onClick={() => setQuestionCount((value) => value + 1)}>1/2/3</button>}
              </>
            ) : <p>{uz ? "Joriy juftlik tugadi." : "РўРµРєСѓС‰РёРµ РїР°СЂС‹ Р·Р°РІРµСЂС€РµРЅС‹."}</p>}
            {losers.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <span className="font-black">{uz ? "Yutqazganlar:" : "РџСЂРѕРёРіСЂР°РІС€РёРµ:"} {losers.join(", ")}</span>
                <button type="button" className="btn-ghost" onClick={randomizeLosers}>{uz ? "Yutqazganlarni qayta qur'a qiling" : "РџРµСЂРµРїСЂРѕРІРµСЃС‚Рё Р¶РµСЂРµР±СЊРµРІРєСѓ РїСЂРѕРёРіСЂР°РІС€РёС…"}</button>
              </div>
            )}
          </section>
        )}

        {tab === "table" && (
          <section className="comic-panel mt-6 overflow-x-auto p-4">
            <div className="mb-4 flex justify-end">
              <button type="button" className="btn-primary" onClick={() => window.print()}>{uz ? "PDF yuklab olish" : "РЎРєР°С‡Р°С‚СЊ PDF"}</button>
            </div>
            <table className="w-full min-w-[700px] border-collapse text-left">
              <thead><tr>{["#", uz ? "Ishtirokchi" : "РЈС‡Р°СЃС‚РЅРёРє", uz ? "O'ynadi" : "РРіСЂС‹", "Wins", "Losses", "Score", "Status"].map((head) => <th key={head} className="border-b-2 border-(--line) p-3">{head}</th>)}</tr></thead>
              <tbody>{tableRows.map((row) => (
                <tr key={row.name}><td className="border-b border-(--line) p-3">{row.rank}</td><td className="border-b border-(--line) p-3 font-black">{row.name}</td><td className="border-b border-(--line) p-3">{row.played}</td><td className="border-b border-(--line) p-3">{row.wins}</td><td className="border-b border-(--line) p-3">{row.losses}</td><td className="border-b border-(--line) p-3">{row.score}</td><td className="border-b border-(--line) p-3">{row.status}</td></tr>
              ))}</tbody>
            </table>
          </section>
        )}
      </div>
    </main>
  );
}
