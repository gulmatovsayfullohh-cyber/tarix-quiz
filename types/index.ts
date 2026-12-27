export type Lang = "en" | "ru" | "uz";
export type GamePlatform = "solo" | "kahoot" | "blooket" | "gimkit" | "bamboozle";
export type GameDifficulty = "easy" | "medium" | "hard";

export interface TopicLink {
  id?: string;
  platform: GamePlatform;
  difficulty: GameDifficulty;
  variant: number;
  url: string;
}

export interface Topic {
  id?: string;
  grade: number;
  subject: string;
  title: string;
  links?: TopicLink[];
}

export interface Question {
  id?: string;
  topic_id?: string | null;
  fan: string;
  mavzu: string;
  savol: string;
  variantlar: string[];
  javob: number;
  izoh: string;
  sinf?: number;
  lang?: Lang;
  status?: "draft" | "published";
  deleted_at?: string | null;
  isLocal?: boolean;
}

/**
 * Public quiz question sent to clients: NEVER includes `javob` (correct index).
 */
export interface PublicQuestion {
  id: string;
  fan: string;
  mavzu: string;
  savol: string;
  variantlar: string[];
  sinf: number;
  lang?: Lang;
}

export interface ShuffledPublicQuestion extends PublicQuestion {
  /** Shuffled options with their original indices so server can verify */
  shuffledOptions: { text: string; originalIndex: number }[];
}

export interface WrongAnswer {
  savol: string;
  sizniki: string;
  togri: string;
  izoh: string;
}

export interface QuizState {
  grade: number;
  fan: string | null;
  mavzu: string | null;
  quiz: ShuffledPublicQuestion[];
  index: number;
  score: number;
  wrong: WrongAnswer[];
  totalCount: number;
  startTime: number | null;
  endTime: number | null;
  elapsedSeconds: number;
}

export interface UserSession {
  type: "telegram" | "guest";
  telegramId?: string;
  username?: string;
  firstName?: string;
  role?: "student" | "teacher" | "admin";
  points?: number;
}
