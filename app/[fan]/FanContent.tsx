"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, ChevronRight } from "lucide-react";
import {
  getMavzular,
  getSavollarSoni,
  fetchQuestions,
  isSameFan,
  isSameTopic,
  localQuestionsWithIds,
  mergeLocalQuestionOverrides,
} from "@/lib/questions";
import Navbar from "@/components/Navbar";
import { useSettingsStore } from "@/lib/settings-store";
import { ruPlural, uzPlural } from "@/lib/translations";
import { useEffect, useState } from "react";
import { Question } from "@/types";

export default function FanContent({ fan }: { fan: string }) {
  const { lang } = useSettingsStore();
  const fanDecoded = decodeURIComponent(fan);
  const [allQuestions, setAllQuestions] = useState<Question[]>(() => {
    if (typeof window !== "undefined") {
      return mergeLocalQuestionOverrides(localQuestionsWithIds());
    }
    return [];
  });
  const mavzular = [...new Set([
    ...getMavzular(fanDecoded),
    ...allQuestions.filter((q) => isSameFan(q.fan, fanDecoded)).map((q) => q.mavzu),
  ])];

  useEffect(() => {
    let active = true;
    fetchQuestions().then((questions) => {
      if (active) setAllQuestions(questions);
    });
    return () => { active = false; };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />

      <main className="section-space flex-1">
        <div className="site-container max-w-3xl">
          {/* Back */}
          <div className="mb-6">
            <Link href="/" className="inline-block">
              <button className="btn-ghost text-xs">
                <ArrowLeft size={14} /> {lang === "uz" ? "Bosh sahifa" : "Главная"}
              </button>
            </Link>
          </div>

          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <span
              className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full"
              style={{ backgroundColor: "var(--primary)", color: "var(--primary-fg)" }}
            >
              8-sinf • {fanDecoded}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-(--text) tracking-tight mt-3 mb-2">
              {fanDecoded}
            </h1>
            <p className="text-xs sm:text-sm text-(--text-muted)">
              {lang === "uz" ? "Test topshirish uchun mavzulardan birini tanlang:" : "Выберите тему для прохождения теста:"}
            </p>
          </motion.div>

          {/* Mavzular ro'yxati */}
          <div className="space-y-3">
            {mavzular.map((mavzu, i) => {
              const count = allQuestions.length > 0
                ? allQuestions.filter((q) => isSameFan(q.fan, fanDecoded) && isSameTopic(q.mavzu, mavzu)).length
                : getSavollarSoni(fanDecoded, mavzu);
              return (
                <motion.div
                  key={mavzu}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Link
                    href={`/${encodeURIComponent(fanDecoded)}/${encodeURIComponent(mavzu)}`}
                    className="block text-decoration-none group"
                  >
                    <div className="glass p-5 rounded-2xl flex items-center justify-between gap-4 group-hover:border-violet-500/50 group-hover:shadow-md transition-all">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className="w-9 h-9 rounded-xl font-extrabold text-sm flex items-center justify-center shrink-0"
                          style={{ backgroundColor: "var(--primary)", color: "var(--primary-fg)" }}
                        >
                          {i + 1}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-sm sm:text-base text-(--text) truncate transition-colors">
                            {mavzu}
                          </h3>
                          <p className="text-xs text-(--text-muted)">
                            {count} {lang === "uz" ? uzPlural(count, "savol") : ruPlural(count, "вопрос", "вопроса", "вопросов")}
                          </p>
                        </div>
                      </div>

                      <div className="w-8 h-8 rounded-full bg-(--bg-muted) flex items-center justify-center text-(--text-muted) group-hover:bg-(--primary) group-hover:text-white transition-all shrink-0">
                        <ChevronRight size={16} />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
