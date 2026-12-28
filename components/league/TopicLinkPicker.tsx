"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { getDict } from "@/lib/i18n";
import { useSettingsStore } from "@/lib/settings-store";
import type { GamePlatform, Topic } from "@/types";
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
  const initialPlatform: Exclude<GamePlatform, "solo"> = platform === "solo" ? "kahoot" : platform;
  const [selectedPlatform, setSelectedPlatform] = useState(initialPlatform);
  const [variant, setVariant] = useState(1);
  const selectablePlatforms: Exclude<GamePlatform, "solo">[] = platform === "solo"
    ? ["kahoot", "gimkit", "blooket"]
    : [platform];
  const selectedLink = (topic.links || []).find((link) =>
    link.flow === (platform === "solo" ? "solo" : "league") &&
    link.platform === selectedPlatform && link.variant === variant
  );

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

      <div className="grid gap-4 sm:grid-cols-[1.2fr_0.8fr]">
        <div className="flex min-h-52 flex-col justify-between rounded-2xl border-2 border-(--border) bg-(--bg-muted) p-4 sm:p-5">
          <div>
            <p className="text-xs font-black uppercase tracking-wide text-(--text-muted)">Platforma</p>
            <h3 className="mt-2 text-2xl font-black text-(--text)">{PLATFORM_NAMES[selectedPlatform] || selectedPlatform}</h3>
            <p className="mt-1 text-sm font-bold text-(--text-muted)">{dict.league.linkPicker.variant} {variant}</p>
          </div>
          {selectedLink ? (
            <a
              key={`${selectedLink.platform}-${selectedLink.variant}`}
              href={selectedLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary mt-5 min-h-12 animate-fade-in"
            >
              <span>{openLabel || dict.league.pro.openLink}</span>
              <ExternalLink size={16} />
            </a>
          ) : (
            <p className="mt-5 rounded-xl border-2 border-(--border) bg-(--bg) p-3 text-center text-sm font-bold text-(--text-muted)">
              {dict.league.pro.noLink}
            </p>
          )}
        </div>
        <div className="rounded-2xl border-2 border-(--border) bg-(--bg) p-4 sm:p-5">
          <p className="mb-3 text-xs font-black uppercase tracking-wide text-(--text-muted)">
            {dict.league.linkPicker.variant}
          </p>
          <div className="grid gap-2">
            {[1, 2].map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={variant === option}
                onClick={() => setVariant(option)}
                className={`animate-fade-in min-h-12 rounded-xl border-2 border-(--border) px-3 text-sm font-black transition-colors ${
                  variant === option
                    ? "bg-(--accent) text-white"
                    : "bg-(--bg-muted) text-(--text)"
                }`}
              >
                {dict.league.linkPicker.variant} {option}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
