import { Question } from "@/types";
import { LOCAL_QUESTIONS } from "./questionsLocal";

export const LOCAL_QUESTION_OVERRIDES_KEY = "top_history_question_overrides";
const LEGACY_KEY = "visola_local_question_overrides";

export function normalizeText(value: string): string {
  return (value || "")
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/[ʻʼ`´’‘]/g, "'")
    .replace(/\s+/g, " ");
}

export function isSameFan(a: string, b: string): boolean {
  return normalizeText(a) === normalizeText(b);
}

export function isSameTopic(a: string, b: string): boolean {
  return normalizeText(a) === normalizeText(b);
}

export function readLocalQuestionOverrides(): Question[] {
  if (typeof window === "undefined") return [];
  try {
    const saved =
      localStorage.getItem(LOCAL_QUESTION_OVERRIDES_KEY) ||
      localStorage.getItem(LEGACY_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? (parsed as Question[]) : [];
  } catch {
    return [];
  }
}

export function mergeLocalQuestionOverrides(questions: Question[]): Question[] {
  const overrides = readLocalQuestionOverrides();
  if (overrides.length === 0) return questions;
  const overridesById = new Map(overrides.filter((q) => q.id).map((q) => [q.id!, q]));
  const merged = questions
    .map((question) => {
      const id = question.id;
      const override = id ? overridesById.get(id) : undefined;
      if (!override) return question;
      overridesById.delete(id!);
      return override.isDeleted ? null : override;
    })
    .filter((question): question is Question => question !== null);

  for (const override of overridesById.values()) {
    if (!override.isDeleted) merged.push(override);
  }
  return merged;
}

export function localQuestionsWithIds(): Question[] {
  return LOCAL_QUESTIONS.map((question, index) => ({
    ...question,
    id: `local-${index}`,
    isLocal: true,
  }));
}

// ----- Savollarni yuklash (API -> fallback: local) -----
export async function fetchQuestions(): Promise<Question[]> {
  try {
    const res = await fetch(`/api/questions?_t=${Date.now()}`, {
      cache: "no-store",
      headers: {
        "Pragma": "no-cache",
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return mergeLocalQuestionOverrides(data);
      }
    }
  } catch {
    // API bo'lmasa yoki tarmoq xatosi bo'lsa lokal savollarga fallback
  }
  return mergeLocalQuestionOverrides(localQuestionsWithIds());
}

// ----- Sinxron (SSR va fallback uchun) lokal yordamchilar -----
export function getFanlar(): string[] {
  const overrides = readLocalQuestionOverrides();
  const all = mergeLocalQuestionOverrides([...localQuestionsWithIds(), ...overrides]);
  return [...new Set(all.map((q) => q.fan))];
}

export function getMavzular(fan: string): string[] {
  const overrides = readLocalQuestionOverrides();
  const all = mergeLocalQuestionOverrides([...localQuestionsWithIds(), ...overrides]);
  return [...new Set(all.filter((q) => isSameFan(q.fan, fan)).map((q) => q.mavzu))];
}

export function getSavollar(fan: string, mavzu: string): Question[] {
  const overrides = readLocalQuestionOverrides();
  const all = mergeLocalQuestionOverrides([...localQuestionsWithIds(), ...overrides]);
  return all.filter((q) => isSameFan(q.fan, fan) && isSameTopic(q.mavzu, mavzu));
}

export function getSavollarSoni(fan: string, mavzu?: string): number {
  const overrides = readLocalQuestionOverrides();
  const all = mergeLocalQuestionOverrides([...localQuestionsWithIds(), ...overrides]);
  if (mavzu) return all.filter((q) => isSameFan(q.fan, fan) && isSameTopic(q.mavzu, mavzu)).length;
  return all.filter((q) => isSameFan(q.fan, fan)).length;
}
