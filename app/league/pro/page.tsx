"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Laptop } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TopicPicker from "@/components/league/TopicPicker";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";
import type { Topic } from "@/types";

type Platform = "kahoot" | "blooket" | "gimkit" | "bamboozle";

function PlatformGenericIcon({ letter }: { letter: string }) {
  return (
    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-[2.5px] border-(--border) bg-(--accent) text-xl font-black text-white">
      {letter}
    </div>
  );
}

export default function ProLeaguePage() {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const t = dict.league.pro;

  const [platform, setPlatform] = useState<Platform | null>(null);
  const [topic, setTopic] = useState<Topic | null>(null);

  const linkForPlatform = (p: Platform, item: Topic): string => {
    if (p === "kahoot") return item.kahoot_url || "";
    if (p === "blooket") return item.blooket_url || "";
    if (p === "gimkit") return item.gimkit_url || "";
    return item.bamboozle_url || "";
  };

  return (
    <div className="min-h-screen flex flex-col bg-(--bg) text-(--text)">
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
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { id: "kahoot" as const, name: "Kahoot", letter: "K" },
                  { id: "blooket" as const, name: "Blooket", letter: "B" },
                  { id: "gimkit" as const, name: "Gimkit", letter: "G" },
                  { id: "bamboozle" as const, name: "Bamboozle", letter: "B" },
                ].map((p, index) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPlatform(p.id)}
                    className="brutal-card brutal-card-interactive animate-fade-in p-6 flex flex-col items-center gap-4 text-center"
                    style={{ animationDelay: `${Math.min(index, 9) * 30}ms` }}
                  >
                    <PlatformGenericIcon letter={p.letter} />
                    <h2 className="text-xl font-black">{p.name}</h2>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="brutal-card max-w-xl mx-auto p-8 text-center space-y-5">
              <span className="inline-block rounded-full border-2 border-(--border) bg-(--bg-muted) px-3 py-1 text-xs font-black uppercase">
                {platform} • {topic.grade}
              </span>
              <h2 className="text-2xl font-black">{topic.title}</h2>

              {linkForPlatform(platform, topic) ? (
                <>
                  <p className="text-sm font-bold text-(--text-muted)">
                    {t.trustedMsg}
                  </p>
                  <a
                    href={linkForPlatform(platform, topic)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                  >
                    <span>{t.openLink}</span>
                    <ExternalLink size={16} />
                  </a>
                </>
              ) : (
                <p className="text-sm font-bold text-(--text-muted)">
                  {t.noLink}
                </p>
              )}

              <div>
                <button
                  type="button"
                  onClick={() => setTopic(null)}
                  className="btn-ghost text-xs"
                >
                  {dict.quizFlow.backTopics}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
