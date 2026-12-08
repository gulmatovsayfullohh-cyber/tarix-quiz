import { create } from "zustand";
import type {
  PublicQuestion,
  QuizState,
  ShuffledPublicQuestion,
  WrongAnswer,
} from "@/types";

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface QuizStore extends QuizState {
  setContext: (grade: number, fan: string, mavzu: string) => void;
  startQuiz: (questions: PublicQuestion[], count: number) => void;
  recordAnswer: (params: {
    chosenText: string;
    correct: boolean;
    correctText: string;
    explanation: string;
  }) => void;
  nextQuestion: () => void;
  finishQuiz: () => void;
  updateTimer: () => void;
  reset: () => void;
}

const initialState: QuizState = {
  grade: 8,
  fan: null,
  mavzu: null,
  quiz: [],
  index: 0,
  score: 0,
  wrong: [],
  totalCount: 0,
  startTime: null,
  endTime: null,
  elapsedSeconds: 0,
};

export const useQuizStore = create<QuizStore>((set, get) => ({
  ...initialState,

  setContext: (grade, fan, mavzu) => set({ grade, fan, mavzu }),

  startQuiz: (questions, count) => {
    const pool = shuffleArray(questions).slice(0, count);
    const quiz: ShuffledPublicQuestion[] = pool.map((q) => {
      const indexed = q.variantlar.map((text, originalIndex) => ({
        text,
        originalIndex,
      }));
      return {
        ...q,
        shuffledOptions: shuffleArray(indexed),
      };
    });

    set({
      quiz,
      index: 0,
      score: 0,
      wrong: [],
      totalCount: quiz.length,
      startTime: Date.now(),
      endTime: null,
      elapsedSeconds: 0,
    });
  },

  recordAnswer: ({ chosenText, correct, correctText, explanation }) => {
    const { quiz, index } = get();
    const q = quiz[index];
    if (!q) return;

    if (correct) {
      set((s) => ({ score: s.score + 1 }));
    } else {
      const wrongItem: WrongAnswer = {
        savol: q.savol,
        sizniki: chosenText,
        togri: correctText,
        izoh: explanation,
      };
      set((s) => ({ wrong: [...s.wrong, wrongItem] }));
    }
  },

  nextQuestion: () => set((s) => ({ index: s.index + 1 })),

  finishQuiz: () => {
    const { startTime } = get();
    const now = Date.now();
    const elapsed = startTime ? Math.floor((now - startTime) / 1000) : 0;
    set({ endTime: now, elapsedSeconds: elapsed });
  },

  updateTimer: () => {
    const { startTime, endTime } = get();
    if (!startTime || endTime) return;
    set({ elapsedSeconds: Math.floor((Date.now() - startTime) / 1000) });
  },

  reset: () => set(initialState),
}));
