"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Gamepad2 } from "lucide-react";
import { fetchQuestions, getSavollarSoni, getSavollar } from "@/lib/questions";
import { useQuizStore } from "@/lib/quiz-store";
import Navbar from "@/components/Navbar";
import { useSettingsStore } from "@/lib/settings-store";
import { useEffect, useState } from "react";

const COUNT_OPTIONS = [5, 10, 15, 20, 30];

export default function MavzuContent({ fan, mavzu }: { fan: string; mavzu: string }) {
  const { lang } = useSettingsStore();
  const router = useRouter();
  const { setFan, setMavzu, startQuiz } = useQuizStore();
  const [questions, setQuestions] = useState(() => getSavollar(fan, mavzu));
  const total = questions.length;

  useEffect(() => {
    let active = true;
    fetchQuestions().then((all) => {
      if (!active) return;
      const filtered = all.filter((question) => question.fan === fan && question.mavzu === mavzu);
      if (filtered.length > 0) setQuestions(filtered);
    });
    return () => { active = false; };
  }, [fan, mavzu]);

  const options = [...COUNT_OPTIONS.filter((n) => n < total), total];

  const handleStart = (count: number) => {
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
              className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto"
              style={{ backgroundColor: "var(--primary)", color: "var(--primary-fg)" }}
            >
              <Gamepad2 size={28} />
            </div>

            <div>
              <span
                className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full"
                style={{ backgroundColor: "color-mix(in srgb, var(--primary) 15%, transparent)", color: "var(--primary)" }}
              >
                {fan}
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-(--text) mt-3 mb-2">
                {mavzu}
              </h1>
              <p className="text-xs sm:text-sm text-(--text-muted)">
                {lang === "uz"
                  ? `Ushbu mavzuda jami ${total} ta savol bor. Nechtasini yechmoqchisiz?`
                  : `В этой теме всего ${total} вопросов. Сколько вы хотите пройти?`}
              </p>
            </div>

            {/* Count Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
              {options.map((n) => {
                const isAll = n === total;
                return (
                  <button
                    key={n}
                    onClick={() => handleStart(n)}
                    className="p-4 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-1 group hover:-translate-y-1"
                    style={isAll ? {
                      borderColor: "var(--primary)",
                      backgroundColor: "color-mix(in srgb, var(--primary) 12%, transparent)",
                      color: "var(--primary)",
                      boxShadow: "0 4px 12px color-mix(in srgb, var(--primary) 25%, transparent)",
                    } : {
                      borderColor: "var(--border)",
                      backgroundColor: "var(--bg-muted)",
                      color: "var(--text)",
                    }}
                  >
                    <span className="text-2xl font-black">{n}</span>
                    <span className="text-xs font-semibold text-(--text-muted)">
                      {isAll ? (lang === "uz" ? "Hammasi" : "Все") : (lang === "uz" ? "ta savol" : "вопросов")}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
