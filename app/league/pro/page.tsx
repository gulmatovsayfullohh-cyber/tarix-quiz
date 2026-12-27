"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Laptop } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TopicPicker from "@/components/league/TopicPicker";
import TopicLinkPicker from "@/components/league/TopicLinkPicker";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";
import type { Topic } from "@/types";

type Platform = "kahoot" | "blooket" | "gimkit";
function PlatformIcon({ letter }: { letter: string }) {
  return <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-[2.5px] border-(--border) bg-(--accent) text-xl font-black text-white">{letter}</div>;
}

export default function ProLeaguePage() {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const t = dict.league.pro;

  const [platform, setPlatform] = useState<Platform | null>(null);
  const [topic, setTopic] = useState<Topic | null>(null);

  return (
    <div className="league-page-shell min-h-screen flex flex-col bg-(--bg) text-(--text)">
      <Navbar />

      <main className="section-space flex-1">
        <div className="site-container max-w-4xl space-y-6">
          <div className="mb-4">
            <Link href="/league" className="btn-ghost min-h-11 px-4 text-xs">
              <ArrowLeft size={14} />
              <span>{dict.league.backLeagues}</span>
            </Link>
          </div>

          <div className="text-center">
            <h1 className="text-3xl font-black text-(--text)">{t.title}</h1>
            <p className="mt-2 text-sm text-(--text-muted)">{t.subtitle}</p>
          </div>

          <div className="rounded-2xl border-2 border-(--border) bg-(--bg-muted) p-4 flex items-center justify-center gap-2.5 text-sm font-extrabold text-(--text)">
            <Laptop size={18} className="shrink-0 text-(--accent)" />
            <span>{t.deviceNote}</span>
          </div>

          {!topic ? (
            <TopicPicker onSelect={setTopic} />
          ) : !platform ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="truncate text-sm font-black">{topic.title}</span>
                <button
                  type="button"
                  onClick={() => setTopic(null)}
                  className="btn-ghost min-h-11 px-4 text-xs"
                >
                  {dict.quizFlow.backTopics}
                </button>
              </div>
              <div className="grid gap-5 sm:grid-cols-3">
                {[
                  { id: "kahoot" as const, name: "Kahoot", letter: "K" },
                  { id: "blooket" as const, name: "Blooket", letter: "B" },
                  { id: "gimkit" as const, name: "Gimkit", letter: "G" },
                ].map((p, index) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPlatform(p.id)}
                    className="brutal-card brutal-card-interactive animate-fade-in p-6 flex flex-col items-center gap-4 text-center"
                    style={{ animationDelay: `${Math.min(index, 9) * 30}ms` }}
                  >
                    <PlatformIcon letter={p.letter} />
                    <h2 className="text-xl font-black">{p.name}</h2>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <TopicLinkPicker
              topic={topic}
              platform={platform}
              onBack={() => setPlatform(null)}
              backLabel={dict.quizFlow.backTopics}
            />
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
