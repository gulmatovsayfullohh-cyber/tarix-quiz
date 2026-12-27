"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TopicPicker from "@/components/league/TopicPicker";
import TopicLinkPicker from "@/components/league/TopicLinkPicker";
import { useSettingsStore } from "@/lib/settings-store";
import { getDict } from "@/lib/i18n";
import type { Topic } from "@/types";

export default function FreeLeaguePage() {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const t = dict.league.free;
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);

  return (
    <div className="league-page-shell flex min-h-screen flex-col bg-(--bg) text-(--line)">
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

          <Image
            src="/assets/bamboozle-reference.webp"
            alt="Bamboozle o‘yinlari"
            width={768}
            height={432}
            className="mx-auto h-48 w-full max-w-3xl rounded-2xl border-2 border-(--border) object-cover shadow-(--brutal-shadow)"
          />

          {!selectedTopic ? (
            <TopicPicker onSelect={setSelectedTopic} />
          ) : (
            <TopicLinkPicker
              topic={selectedTopic}
              platform="bamboozle"
              onBack={() => setSelectedTopic(null)}
              backLabel={t.selectTopicFirst}
              openLabel={t.openTopicLink}
            />
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
