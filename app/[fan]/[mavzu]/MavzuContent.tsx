"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Gamepad2, RefreshCw, AlertCircle } from "lucide-react";
import { fetchQuestions, getSavollar, isSameFan, isSameTopic } from "@/lib/questions";
import { useQuizStore } from "@/lib/quiz-store";
import Navbar from "@/components/Navbar";
import { useSettingsStore } from "@/lib/settings-store";
import { useEffect, useState } from "react";
import { Question } from "@/types";

const COUNT_OPTIONS = [5, 10, 15, 20, 30];

export default function MavzuContent({ fan, mavzu }: { fan: string; mavzu: string }) {
  const { lang } = useSettingsStore();
  const router = useRouter();
  const { setFan, setMavzu, startQuiz } = useQuizStore();
  const [questions, setQuestions] = useState<Question[]>(() => getSavollar(fan, mavzu));
  const [loading, setLoading] = useState(() => getSavollar(fan, mavzu).length === 0);

  useEffect(() => {
    let active = true;
    fetchQuestions()
      .then((all) => {
        if (!active) return;
        const filtered = all.filter(
          (q) => isSameFan(q.fan, fan) && isSameTopic(q.mavzu, mavzu)
        );
        setQuestions(filtered);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fan, mavzu]);

  const total = questions.length;
  const options = Array.from(
    new Set([...COUNT_OPTIONS.filter((n) => n < total), total])
  ).filter((n) => n > 0);

  const handleStart = (count: number) => {
    if (count <= 0 || questions.length === 0) return;
    setFan(fan);
    setMavzu(mavzu);
    startQuiz(questions, count);
    router.push("/quiz");
  };

  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />

      <main className="section-space flex-1">
        <div className="site-container max-w-2xl">
          {/* Back */}
          <div className="mb-6">
            <Link href={`/${encodeURIComponent(fan)}`} className="inline-block">
              <button className="btn-ghost text-xs">
                <ArrowLeft size={14} /> {lang === "uz" ? "Mavzularga qaytish" : "Назад к темам"}
              </button>
            </Link>
          </div>

          {/* Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="liquid-border p-6 sm:p-8 rounded-3xl text-center space-y-6"
          >
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto shadow-md"
              style={{ backgroundColor: "var(--primary)", color: "var(--primary-fg)" }}
            >
              <Gamepad2 size={28} />
            </div>

            <div>
              <span
                className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--primary) 15%, transparent)",
                  color: "var(--primary)",
                }}
              >
                {fan}
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-(--text) mt-3 mb-2">
                {mavzu}
              </h1>
              <p className="text-xs sm:text-sm text-(--text-muted)">
                {loading
                  ? (lang === "uz" ? "Savollar yuklanmoqda..." : "Загрузка вопросов...")
                  : total > 0
                  ? (lang === "uz"
                      ? `Ushbu mavzuda jami ${total} ta savol bor. Nechtasini yechmoqchisiz?`
                      : `В этой теме всего ${total} вопросов. Сколько вы хотите пройти?`)
                  : (lang === "uz"
                      ? "Bu mavzuda hozircha savollar mavjud emas."
                      : "В этой теме пока нет вопросов.")}
              </p>
            </div>

            {loading ? (
              <div className="py-8 flex flex-col items-center justify-center gap-3">
                <RefreshCw size={24} className="animate-spin text-(--primary)" />
                <span className="text-xs text-(--text-muted) font-semibold">
                  {lang === "uz" ? "Kuting, savollar yuklanmoqda..." : "Подождите, идёт загрузка..."}
                </span>
              </div>
            ) : total === 0 ? (
              <div className="py-6 space-y-4">
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs flex items-center justify-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>
                    {lang === "uz"
                      ? "Ushbu mavzuda hali savol qo'shilmagan."
                      : "В этой теме ещё не добавлены вопросы."}
                  </span>
                </div>
                <Link href={`/${encodeURIComponent(fan)}`} className="inline-block">
                  <button className="btn-primary text-xs">
                    {lang === "uz" ? "Boshqa mavzuni tanlash" : "Выбрать другую тему"}
                  </button>
                </Link>
              </div>
            ) : (
              /* Count Buttons */
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                {options.map((n) => {
                  const isAll = n === total;
                  return (
                    <button
                      key={n}
                      onClick={() => handleStart(n)}
                      className="p-4 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-1 group hover:-translate-y-1"
                      style={
                        isAll
                          ? {
                              borderColor: "var(--primary)",
                              backgroundColor: "color-mix(in srgb, var(--primary) 12%, transparent)",
                              color: "var(--primary)",
                              boxShadow: "0 4px 12px color-mix(in srgb, var(--primary) 25%, transparent)",
                            }
                          : {
                              borderColor: "var(--border)",
                              backgroundColor: "var(--bg-muted)",
                              color: "var(--text)",
                            }
                      }
                    >
                      <span className="text-2xl font-black">{n}</span>
                      <span className="text-xs font-semibold text-(--text-muted)">
                        {isAll
                          ? lang === "uz"
                            ? "Hammasi"
                            : "Все"
                          : lang === "uz"
                          ? "ta savol"
                          : "вопросов"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
