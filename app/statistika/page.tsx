"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BarChart2, Timer } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";

interface ResultRow {
  id: string;
  fan: string;
  mavzu: string;
  score: number;
  total: number;
  time_spent?: number;
  taken_at: string;
}

export default function StatistikaPage() {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const [results, setResults] = useState<ResultRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    fetch("/api/results")
      .then((res) => {
        if (res.status === 401) {
          setDenied(true);
          return [];
        }
        return res.json();
      })
      .then((data) => {
        setResults(Array.isArray(data) ? data : []);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />
      <main className="section-space flex-1">
        <div className="site-container max-w-4xl space-y-6">
          <div className="flex items-center justify-between">
            <Link href="/admin" className="btn-ghost min-h-11 px-4 text-xs">
              <ArrowLeft size={14} />
              <span>{dict.nav.admin}</span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-[2.5px] border-(--border) bg-(--accent) text-[#111111]">
              <BarChart2 size={24} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black">{dict.result.title}</h1>
          </div>

          {loading ? (
            <div className="brutal-card p-8 text-center font-bold">
              {dict.quizFlow.loadingQuestions}
            </div>
          ) : denied ? (
            <div className="brutal-card p-8 text-center space-y-3">
              <p className="font-black text-lg">{dict.admin.accessDeniedTitle}</p>
              <Link href="/admin/login" className="btn-primary inline-flex">
                {dict.admin.goLogin}
              </Link>
            </div>
          ) : results.length === 0 ? (
            <div className="brutal-card p-8 text-center text-sm font-bold text-(--text-muted)">
              0 results
            </div>
          ) : (
            <div className="space-y-2.5">
              {results.map((r) => (
                <div
                  key={r.id}
                  className="brutal-card p-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="font-extrabold text-sm truncate">{r.mavzu}</p>
                    <p className="text-xs text-(--text-muted)">{r.fan}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-sm font-black">
                    <span className="inline-flex items-center gap-1 text-xs text-(--text-muted)">
                      <Timer size={13} />
                      {r.time_spent || 0}s
                    </span>
                    <span className="rounded-lg bg-(--accent) px-2.5 py-1 text-[#111111]">
                      {r.score}/{r.total}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
