"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Laptop } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TopicPicker from "@/components/league/TopicPicker";
import TopicLinkPicker from "@/components/league/TopicLinkPicker";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";
import type { GamePlatform, Topic } from "@/types";

type Platform = Exclude<GamePlatform, "solo">;
const PLATFORM_IMAGES: Record<Platform, string[]> = {
  kahoot: ["/assets/kahoot-reference.webp", "/assets/kahoot-library-reference.webp"],
  blooket: ["/assets/blooket-reference.webp", "/assets/blooket-phone-reference.webp"],
  gimkit: ["/assets/gimkit-reference.webp", "/assets/gimkit-modes-reference.webp"],
  bamboozle: ["/assets/bamboozle-reference.webp"],
};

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
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { id: "kahoot" as const, name: "Kahoot" },
                  { id: "blooket" as const, name: "Blooket" },
                  { id: "gimkit" as const, name: "Gimkit" },
                  { id: "bamboozle" as const, name: "Bamboozle" },
                ].map((p, index) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPlatform(p.id)}
                    className="brutal-card brutal-card-interactive animate-fade-in overflow-hidden p-3 flex flex-col items-center gap-3 text-center"
                    style={{ animationDelay: `${Math.min(index, 9) * 30}ms` }}
                  >
                    <div className="flex h-36 w-full gap-2 overflow-hidden rounded-xl">
                      {PLATFORM_IMAGES[p.id].map((src) => (
                        <Image key={src} src={src} alt={`${p.name} o‘yini`} width={480} height={240} className="min-w-0 flex-1 rounded-xl border-2 border-(--border) object-cover" />
                      ))}
                    </div>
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
