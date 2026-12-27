"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { getDict } from "@/lib/i18n";
import { useSettingsStore } from "@/lib/settings-store";
import type { GameDifficulty, GamePlatform, Topic } from "@/types";

const DIFFICULTIES: GameDifficulty[] = ["easy", "medium", "hard"];

interface TopicLinkPickerProps {
  topic: Topic;
  platform: GamePlatform;
  onBack?: () => void;
  backLabel?: string;
  openLabel?: string;
}

export default function TopicLinkPicker({
  topic,
  platform,
  onBack,
  backLabel,
  openLabel,
}: TopicLinkPickerProps) {
  const { lang } = useSettingsStore();
  const dict = getDict(lang);
  const [difficulty, setDifficulty] = useState<GameDifficulty>(() =>
    DIFFICULTIES.find((level) =>
      topic.links?.some((link) => link.platform === platform && link.difficulty === level)
    ) || "easy"
  );
  const links = (topic.links || []).filter((link) =>
    link.platform === platform && (platform === "bamboozle" || link.difficulty === difficulty)
  );
  const [selectedVariant, setSelectedVariant] = useState(1);
  const availableVariants = Array.from(new Set(links.map((link) => link.variant))).sort();
  const activeVariant = availableVariants.includes(selectedVariant) ? selectedVariant : (availableVariants[0] ?? 1);
  const selectedLinks = platform === "bamboozle" ? links.filter((link) => link.variant === activeVariant) : links;

  return (
    <section className="brutal-card mx-auto max-w-2xl space-y-5 p-6 sm:p-8 animate-fade-in">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-xl font-black">{topic.title}</h2>
          <p className="text-sm font-bold text-(--text-muted)">
            {topic.grade} {dict.quizFlow.gradeLabel} · {topic.subject}
          </p>
        </div>
        {onBack && (
          <button type="button" onClick={onBack} className="btn-ghost min-h-10 px-3 text-xs">
            {backLabel || dict.quizFlow.backTopics}
          </button>
        )}
      </div>

      {platform !== "bamboozle" && <div>
        <p className="mb-2 text-xs font-black uppercase text-(--text-muted)">
          {dict.league.linkPicker.difficulty}
        </p>
        <div className="grid grid-cols-3 gap-2">
          {DIFFICULTIES.map((level) => (
            <button
              key={level}
              type="button"
              aria-pressed={difficulty === level}
              onClick={() => setDifficulty(level)}
              className={`min-h-11 rounded-xl border-2 border-(--border) px-2 text-sm font-black transition-colors ${
                difficulty === level
                  ? "bg-(--accent) text-white"
                  : "bg-(--bg-muted) text-(--text)"
              }`}
            >
              {dict.league.linkPicker[level]}
            </button>
          ))}
        </div>
      </div>}

      {platform === "bamboozle" && availableVariants.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-black uppercase text-(--text-muted)">{dict.league.linkPicker.variant}</p>
          <div className="flex gap-2">
            {[1, 2, 3].map((variant) => {
              const available = availableVariants.includes(variant);
              return <button key={variant} type="button" disabled={!available} aria-pressed={activeVariant === variant} onClick={() => setSelectedVariant(variant)} className={`rounded-lg border-2 border-(--border) px-3 py-2 text-sm font-black ${available ? "bg-(--accent) text-white" : "bg-(--bg-muted) text-(--text-muted) opacity-50"}`}>{variant}</button>;
            })}
          </div>
        </div>
      )}
      {selectedLinks.length > 0 ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {selectedLinks.map((link) => (
            <a
              key={`${link.platform}-${link.difficulty}-${link.variant}`}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary min-h-12 animate-fade-in"
            >
              <span>
                {selectedLinks.length > 1
                  ? `${dict.league.linkPicker.variant} ${link.variant}`
                  : openLabel || dict.league.pro.openLink}
              </span>
              <ExternalLink size={16} />
            </a>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border-2 border-(--border) bg-(--bg-muted) p-4 text-center text-sm font-bold text-(--text-muted)">
          {dict.league.pro.noLink}
        </p>
      )}
    </section>
  );
}
