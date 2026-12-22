"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TopicPicker from "@/components/league/TopicPicker";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";
import type { Topic } from "@/types";

export default function FreeLeaguePage() {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const t = dict.league.free;
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);

  return (
    <div className="flex min-h-screen flex-col bg-(--bg) text-(--line)">
      <Navbar />
      <main className="section-space flex-1">
        <div className="site-container max-w-5xl space-y-6">
          <Link href="/league" className="btn-ghost min-h-11 px-4 text-xs">
            <ArrowLeft size={14} />
            <span>{dict.league.backLeagues}</span>
          </Link>

          <header className="text-center">
            <h1 className="text-3xl font-black">{t.title}</h1>
            <p className="mt-2 text-sm text-(--text-muted)">{t.subtitle}</p>
          </header>

          {!selectedTopic ? (
            <TopicPicker onSelect={setSelectedTopic} />
          ) : (
            <section className="brutal-card animate-fade-in mx-auto max-w-xl space-y-5 p-8 text-center">
              <h2 className="text-xl font-black">{selectedTopic.title}</h2>
              <p className="text-sm font-bold text-(--text-muted)">
                {selectedTopic.grade} {dict.quizFlow.gradeLabel} · {selectedTopic.subject}
              </p>
              {selectedTopic.bamboozle_url ? (
                <a
                  href={selectedTopic.bamboozle_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
                  <span>{t.openTopicLink}</span>
                  <ExternalLink size={16} />
                </a>
              ) : (
                <p className="text-sm font-bold text-(--text-muted)">
                  {t.noLink}
                </p>
              )}
              <button
                type="button"
                onClick={() => setSelectedTopic(null)}
                className="btn-ghost text-xs"
              >
                {t.selectTopicFirst}
              </button>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
