"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { getDict } from "@/lib/i18n";
import { useSettingsStore } from "@/lib/settings-store";
import type { GameDifficulty, GamePlatform, Topic } from "@/types";

const DIFFICULTIES: GameDifficulty[] = ["easy", "medium", "hard"];
const PLATFORM_NAMES: Partial<Record<GamePlatform, string>> = {
  kahoot: "Kahoot",
  blooket: "Blooket",
  gimkit: "Gimkit",
  solo: "Solo test",
};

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
  const initialPlatform: GamePlatform = platform === "solo" ? "kahoot" : platform;
  const [selectedPlatform, setSelectedPlatform] = useState(initialPlatform);
  const [difficulty, setDifficulty] = useState<GameDifficulty>(() =>
    DIFFICULTIES.find((level) =>
      topic.links?.some((link) => link.platform === initialPlatform && link.difficulty === level)
    ) || "easy"
  );
  const selectablePlatforms: GamePlatform[] = platform === "solo"
    ? ["kahoot", "gimkit", "blooket"]
    : [platform];
  const links = (topic.links || []).filter((link) =>
    link.platform === selectedPlatform && (selectedPlatform === "bamboozle" || link.difficulty === difficulty)
  );
  const availableVariants = Array.from(new Set(links.map((link) => link.variant))).sort();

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

      {platform === "solo" && (
        <div>
          <p className="mb-2 text-xs font-black uppercase tracking-wide text-(--text-muted)">Platforma</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {selectablePlatforms.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={selectedPlatform === option}
                onClick={() => setSelectedPlatform(option)}
                className={`min-h-11 rounded-xl border-2 border-(--border) px-3 text-sm font-black transition-colors ${
                  selectedPlatform === option
                    ? "bg-(--accent) text-white"
                    : "bg-(--bg-muted) text-(--text)"
                }`}
              >
                {PLATFORM_NAMES[option] || option}
              </button>
            ))}
          </div>
        </div>
      )}

      {selectedPlatform === "bamboozle" ? (
        <>
          {availableVariants.length === 0 && <p className="rounded-xl border-2 border-(--border) bg-(--bg-muted) p-4 text-center text-sm font-bold text-(--text-muted)">{dict.league.pro.noLink}</p>}
          <div className="grid grid-cols-3 gap-4 pt-2">
            {[1, 2, 3].map((variant) => {
              const link = links.find((item) => item.variant === variant);
              return link ? (
                <a key={variant} href={link.url} target="_blank" rel="noopener noreferrer" className="brutal-card brutal-card-interactive flex min-h-28 items-center justify-center bg-(--accent) text-5xl font-black text-white sm:min-h-36 sm:text-6xl" aria-label={`${dict.league.linkPicker.variant} ${variant}`}>
                  {variant}
                </a>
              ) : (
                <button key={variant} type="button" disabled className="flex min-h-28 items-center justify-center rounded-2xl border-2 border-(--border) bg-(--bg-muted) text-5xl font-black text-(--text-muted) opacity-50 sm:min-h-36 sm:text-6xl" aria-label={`${dict.league.linkPicker.variant} ${variant}`}>
                  {variant}
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div className="grid gap-4 sm:grid-cols-[1.2fr_0.8fr]">
          <div className="flex min-h-52 flex-col justify-between rounded-2xl border-2 border-(--border) bg-(--bg-muted) p-4 sm:p-5">
            <div>
              <p className="text-xs font-black uppercase tracking-wide text-(--text-muted)">Platforma</p>
              <h3 className="mt-2 text-2xl font-black text-(--text)">{PLATFORM_NAMES[selectedPlatform] || selectedPlatform}</h3>
              <p className="mt-1 text-sm font-bold text-(--text-muted)">{dict.league.linkPicker[difficulty]}</p>
            </div>
            {links.length > 0 ? links.map((link) => (
              <a
                key={`${link.platform}-${link.difficulty}-${link.variant}`}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary mt-5 min-h-12 animate-fade-in"
              >
                <span>{openLabel || dict.league.pro.openLink}</span>
                <ExternalLink size={16} />
              </a>
            )) : (
              <p className="mt-5 rounded-xl border-2 border-(--border) bg-(--bg) p-3 text-center text-sm font-bold text-(--text-muted)">
                {dict.league.pro.noLink}
              </p>
            )}
          </div>
          <div className="rounded-2xl border-2 border-(--border) bg-(--bg) p-4 sm:p-5">
            <p className="mb-3 text-xs font-black uppercase tracking-wide text-(--text-muted)">
              {dict.league.linkPicker.difficulty}
            </p>
            <div className="grid gap-2">
              {DIFFICULTIES.map((level) => (
                <button
                  key={level}
                  type="button"
                  aria-pressed={difficulty === level}
                  onClick={() => setDifficulty(level)}
                  className={`animate-fade-in min-h-12 rounded-xl border-2 border-(--border) px-3 text-sm font-black transition-colors ${
                    difficulty === level
                      ? "bg-(--accent) text-white"
                      : "bg-(--bg-muted) text-(--text)"
                  }`}
                >
                  {dict.league.linkPicker[level]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
