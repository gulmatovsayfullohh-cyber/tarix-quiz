"use client";
import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart2,
  Trophy,
  Target,
  TrendingUp,
  BookOpen,
  Calendar,
  AlertCircle,
  ArrowLeft,
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  LogIn,
  Timer,
  CheckCircle2,
} from "lucide-react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { useSettingsStore } from "@/lib/settings-store";
import { ruPlural, uzPlural, t } from "@/lib/translations";

interface Result {
  id: string;
  fan: string;
  mavzu: string;
  score: number;
  total: number;
  time_spent?: number;
  taken_at: string;
}

interface StatCard {
  fan: string;
  mavzu: string;
  count: number;
  avgPct: number;
  best: number;
}

function formatDuration(totalSeconds?: number): string {
  if (!totalSeconds) return "РІР‚вЂќ";
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export default function StatsPage() {
  const { lang } = useSettingsStore();
  const strings = t[lang];

  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [token, setToken] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/results");
      if (res.status === 401) {
        setToken("");
        return;
      }
      const data = await res.json();
      setResults(Array.isArray(data) ? data : []);
      setToken("session");
      setError("");
    } catch {
      setError(lang === "uz" ? "Statistikani yuklashda xatolik yuz berdi." : "Р С›РЎв‚¬Р С‘Р В±Р С”Р В° Р В·Р В°Р С–РЎР‚РЎС“Р В·Р С”Р С‘ РЎРѓРЎвЂљР В°РЎвЂљР С‘РЎРѓРЎвЂљР С‘Р С”Р С‘.");
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!tokenInput.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: tokenInput, lang }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || (lang === "uz" ? "Kirishda xatolik yuz berdi." : "Р СњР Вµ РЎС“Р Т‘Р В°Р В»Р С•РЎРѓРЎРЉ Р Р†Р С•Р в„–РЎвЂљР С‘."));
        return;
      }
      setToken("session");
      setTokenInput("");
      await fetchStats();
    } catch {
      setError(lang === "uz" ? "Server bilan aloqa uzildi." : "Р СњР Вµ РЎС“Р Т‘Р В°Р В»Р С•РЎРѓРЎРЉ РЎРѓР Р†РЎРЏР В·Р В°РЎвЂљРЎРЉРЎРѓРЎРЏ РЎРѓ РЎРѓР ВµРЎР‚Р Р†Р ВµРЎР‚Р С•Р С.");
    } finally {
      setLoading(false);
    }
  };

  // Hisoblar
  const totalSessions = results.length;
  const avgScore =
    totalSessions > 0
      ? Math.round(results.reduce((s, r) => s + (r.score / r.total) * 100, 0) / totalSessions)
      : 0;
  const perfect = results.filter((r) => r.score === r.total).length;

  const byMavzu: Record<string, Result[]> = {};
  results.forEach((r) => {
    const key = `${r.fan}|||${r.mavzu}`;
    if (!byMavzu[key]) byMavzu[key] = [];
    byMavzu[key].push(r);
  });

  const statCards: StatCard[] = Object.entries(byMavzu)
    .map(([key, items]) => {
      const [fan, mavzu] = key.split("|||");
      const avgPct = Math.round(
        items.reduce((s, r) => s + (r.score / r.total) * 100, 0) / items.length
      );
      const best = Math.max(...items.map((r) => Math.round((r.score / r.total) * 100)));
      return { fan, mavzu, count: items.length, avgPct, best };
    })
    .sort((a, b) => b.count - a.count);

  const recent = [...results]
    .sort((a, b) => new Date(b.taken_at).getTime() - new Date(a.taken_at).getTime())
    .slice(0, 15);

  function pctColor(p: number) {
    if (p >= 90) return "var(--score-excellent)";
    if (p >= 70) return "var(--score-good)";
    if (p >= 50) return "var(--score-mid)";
    return "var(--score-low)";
  }

  // LOGIN SCREEN
  if (!token) {
    return (
      <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
        <Navbar />
        <main className="section-space flex min-h-[calc(100vh-72px)] items-center justify-center">
          <div className="site-container flex justify-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="liquid-border relative z-10 w-full max-w-110 p-6 sm:p-8 bg-(--bg-elevated)"
            >
              <div className="flex items-center justify-between mb-8">
                <Link
                  href="/"
                  className="text-xs font-semibold text-slate-500 hover:text-violet-600 flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft size={14} />
                  {strings.quiz.home}
                </Link>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                  <ShieldCheck size={12} />
                  {lang === "uz" ? "Natijalar" : "Р В Р ВµР В·РЎС“Р В»РЎРЉРЎвЂљР В°РЎвЂљРЎвЂ№"}
                </span>
              </div>

              <div className="text-center mb-8">
                <div className="relative inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-linear-to-tr from-(--primary) to-(--primary-hover) text-(--primary-contrast) shadow-lg shadow-violet-500/30 mb-4">
                  <BarChart2 size={26} />
                </div>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mb-2">
                  {strings.stats.title}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 max-w-xs mx-auto">
                  {lang === "uz"
                    ? "O'quvchilar natijalarini ko'rish uchun token kiriting"
                    : "Р вЂ™Р Р†Р ВµР Т‘Р С‘РЎвЂљР Вµ РЎвЂљР С•Р С”Р ВµР Р… Р Т‘Р В»РЎРЏ Р С—РЎР‚Р С•РЎРѓР СР С•РЎвЂљРЎР‚Р В° РЎР‚Р ВµР В·РЎС“Р В»РЎРЉРЎвЂљР В°РЎвЂљР С•Р Р† РЎвЂљР ВµРЎРѓРЎвЂљР С‘РЎР‚Р С•Р Р†Р В°Р Р…Р С‘РЎРЏ"}
                </p>
              </div>

              {error && (
                <div className="p-3 mb-5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs flex items-center gap-2">
                  <AlertCircle size={15} />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    placeholder={lang === "uz" ? "Admin tokenini kiriting" : "Р вЂ™Р Р†Р ВµР Т‘Р С‘РЎвЂљР Вµ РЎвЂљР С•Р С”Р ВµР Р… Р В°Р Т‘Р СР С‘Р Р…Р С‘РЎРѓРЎвЂљРЎР‚Р В°РЎвЂљР С•РЎР‚Р В°"}
                    className="modern-input pr-10"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <button type="submit" className="btn-primary w-full">
                  <LogIn size={16} /> {lang === "uz" ? "Kirish" : "Р вЂ™Р С•Р в„–РЎвЂљР С‘"}
                </button>
              </form>
            </motion.div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />

      <main className="section-space flex-1">
        <div className="site-container">
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
                <Link href="/" className="hover:text-violet-600 flex items-center gap-1">
                  <ArrowLeft size={13} /> {strings.quiz.home}
                </Link>
                <span>/</span>
                <Link href="/admin" className="hover:text-violet-600">
                  Admin
                </Link>
                <span>/</span>
                <span className="text-emerald-600">{strings.nav.stats}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
                {strings.stats.title}
              </h1>
            </div>

            <div className="flex items-center gap-2.5">
              <Link href="/admin">
                <button className="btn-ghost">{strings.nav.admin}</button>
              </Link>
              <button
                onClick={async () => {
                  await fetch("/api/admin/session", { method: "DELETE" });
                  setToken("");
                  setResults([]);
                }}
                className="btn-ghost text-rose-500 hover:text-rose-600"
              >
                {strings.admin.logout}
              </button>
            </div>
          </header>

          {loading ? (
            <div className="py-24 text-center">
              <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-slate-500">
                {lang === "uz" ? "Statistika hisoblanmoqda..." : "Р В Р В°РЎРѓРЎвЂЎР ВµРЎвЂљ РЎРѓРЎвЂљР В°РЎвЂљР С‘РЎРѓРЎвЂљР С‘Р С”Р С‘..."}
              </p>
            </div>
          ) : (
            <>
              {/* Top 4 ko'rsatkich */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-8">
                {[
                  {
                    icon: <Target size={20} />,
                    label: strings.stats.totalAttempts,
                    value: totalSessions,
                    color: "text-blue-500",
                    bg: "bg-blue-500/10",
                  },
                  {
                    icon: <TrendingUp size={20} />,
                    label: strings.stats.avgScore,
                    value: `${avgScore}%`,
                    color: "text-emerald-500",
                    bg: "bg-emerald-500/10",
                  },
                  {
                    icon: <Trophy size={20} />,
                    label: strings.stats.perfectCount,
                    value: perfect,
                    color: "text-amber-500",
                    bg: "bg-amber-500/10",
                  },
                  {
                    icon: <BookOpen size={20} />,
                    label: strings.stats.coveredTopics,
                    value: statCards.length,
                    color: "text-violet-500",
                    bg: "bg-violet-500/10",
                  },
                ].map((c, i) => (
                  <div key={i} className="glass p-4 rounded-2xl flex items-center gap-3.5">
                    <div className={`w-10 h-10 rounded-xl ${c.bg} ${c.color} flex items-center justify-center shrink-0`}>
                      {c.icon}
                    </div>
                    <div>
                      <div className={`text-xl font-extrabold tracking-tight ${c.color}`}>{c.value}</div>
                      <div className="text-xs text-slate-500">{c.label}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Mavzular kesimida */}
              {statCards.length > 0 && (
                <div className="space-y-4 mb-10">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600 flex items-center gap-2">
                      <BarChart2 size={16} className="text-violet-600" />
                      {strings.stats.byTopic}
                    </h2>
                    <span className="text-xs text-slate-500">{lang === "uz" ? uzPlural(statCards.length, "mavzu") : ruPlural(statCards.length, "РЎвЂљР ВµР СР В°", "РЎвЂљР ВµР СРЎвЂ№", "РЎвЂљР ВµР С")}</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {statCards.map((s, i) => (
                      <div key={i} className="glass p-4 rounded-2xl space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-bold text-slate-900 leading-snug">{s.mavzu}</h4>
                            <p className="text-xs text-slate-500 mt-0.5">{s.fan} Р’В· {lang === "uz" ? uzPlural(s.count, "topshirilgan") : ruPlural(s.count, "Р С—РЎР‚Р С•РЎвЂ¦Р С•Р В¶Р Т‘Р ВµР Р…Р С‘Р Вµ", "Р С—РЎР‚Р С•РЎвЂ¦Р С•Р В¶Р Т‘Р ВµР Р…Р С‘РЎРЏ", "Р С—РЎР‚Р С•РЎвЂ¦Р С•Р В¶Р Т‘Р ВµР Р…Р С‘Р в„–")}</p>
                          </div>
                          <span className="text-xs font-black px-2.5 py-0.5 rounded-lg bg-slate-100" style={{ color: pctColor(s.avgPct) }}>
                            {s.avgPct}%
                          </span>
                        </div>

                        <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{
                              width: `${s.avgPct}%`,
                              backgroundColor: pctColor(s.avgPct),
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* So'nggi testlar va sarflangan vaqt */}
              {recent.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600 flex items-center gap-2">
                      <Calendar size={16} className="text-sky-500" />
                      {strings.stats.recent}
                    </h2>
                  </div>

                  <div className="glass rounded-2xl divide-y divide-slate-200 overflow-hidden">
                    {recent.map((r) => {
                      const pct = Math.round((r.score / r.total) * 100);
                      const date = new Date(r.taken_at);
                      return (
                        <div key={r.id} className="p-4 flex items-center justify-between gap-3 text-xs hover:bg-slate-100/50 transition-colors">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-12 font-black text-center py-1 rounded-lg bg-slate-100" style={{ color: pctColor(pct) }}>
                              {pct}%
                            </span>
                            <div className="truncate">
                              <div className="font-bold text-slate-900 truncate">{r.mavzu}</div>
                              <div className="text-slate-500 text-[11px]">{r.fan}</div>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 text-right shrink-0">
                            {r.time_spent ? (
                              <div className="flex items-center gap-1 font-mono font-bold text-violet-600">
                                <Timer size={13} />
                                <span>{formatDuration(r.time_spent)}</span>
                              </div>
                            ) : null}
                            <div>
                              <div className="text-slate-800 font-bold">{r.score}/{r.total} to&apos;g&apos;ri</div>
                              <div className="text-slate-400 text-[10px]">
                                {date.toLocaleDateString("uz-UZ")} {date.toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" })}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
