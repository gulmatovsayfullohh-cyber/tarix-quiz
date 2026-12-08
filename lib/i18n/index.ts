import { en } from "./en";
import { ru } from "./ru";
import { uz } from "./uz";
import type { Lang } from "@/types";

export const dictionaries = { en, ru, uz } as const;

export function getDict(lang: Lang) {
  return dictionaries[lang] || en;
}

export function detectBrowserLang(): Lang {
  if (typeof navigator === "undefined") return "en";
  const raw = (navigator.language || "en").toLowerCase();
  if (raw.startsWith("uz")) return "uz";
  if (raw.startsWith("ru")) return "ru";
  if (raw.startsWith("en")) return "en";
  return "en";
}
