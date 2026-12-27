import { supabaseAdmin } from "@/utils/supabase/admin";
import { LOCAL_QUESTIONS } from "@/lib/questionsLocal";
import { isSameText } from "@/lib/curriculum";
import { getMissingSupabaseEnv } from "@/lib/supabase-config";
import type { PublicQuestion, Topic } from "@/types";

export function isDatabaseConfigured(): boolean {
  return getMissingSupabaseEnv().length === 0;
}

export async function getTopicsFromDb(filters?: {
  grade?: number;
  subject?: string;
}): Promise<Topic[]> {
  if (isDatabaseConfigured()) {
    try {
      let topicQuery = supabaseAdmin
        .from("topics")
        .select("id, grade, subject, title, topic_links(id, platform, difficulty, variant, url)")
        .order("grade", { ascending: true })
        .order("title", { ascending: true });

      if (filters?.grade) topicQuery = topicQuery.eq("grade", filters.grade);

      const { data: topicsData, error: topicsError } = await topicQuery;
      if (topicsError) throw topicsError;
      const topics = (topicsData || []).filter(
        (topic) => !filters?.subject || isSameText(topic.subject, filters.subject)
      );

      return topics.map(({ topic_links, ...topic }) => ({
        ...topic,
        links: (topic_links || []).map((link) => ({
          id: link.id,
          platform: link.platform,
          difficulty: link.difficulty,
          variant: link.variant,
          url: link.url,
        })).sort((left, right) => left.variant - right.variant),
      }));
    } catch (err) {
      console.error("Supabase getTopicsFromDb failed:", err);
      throw err;
    }
  } else {
    return [];
  }
}

export async function getPublicQuestionsByTopic(params: {
  grade: number;
  subject: string;
  topic: string;
  page?: number;
  limit?: number;
}): Promise<{ questions: PublicQuestion[]; total: number }> {
  const page = Math.max(1, params.page || 1);
  const limit = Math.min(100, Math.max(1, params.limit || 50));

  if (isDatabaseConfigured()) {
    try {
      const { data, error } = await supabaseAdmin
        .from("questions")
        .select("id, fan, mavzu, savol, variantlar, sinf, lang")
        .eq("sinf", params.grade)
        .eq("status", "published")
        .is("deleted_at", null);

      if (error) throw error;
      const matched = (data || []).filter(
        (q) =>
          isSameText(q.fan, params.subject) &&
          isSameText(q.mavzu, params.topic)
      );
      const start = (page - 1) * limit;
      const paged = matched.slice(start, start + limit).map((q) => ({
        id: String(q.id),
        fan: q.fan,
        mavzu: q.mavzu,
        savol: q.savol,
        variantlar: q.variantlar,
        sinf: q.sinf || params.grade,
        lang: q.lang || "uz",
      }));
      return { questions: paged, total: matched.length };
    } catch (err) {
      console.error("Supabase getPublicQuestionsByTopic failed:", err);
      throw err;
    }
  } else {
    return { questions: [], total: 0 };
  }
}

export async function verifyAnswerOnServer(
  questionId: string,
  selectedOriginalIndex: number
): Promise<{
  correct: boolean;
  correctOriginalIndex: number;
  correctText: string;
  explanation: string;
} | null> {
  if (questionId.startsWith("local-")) {
    const idx = Number(questionId.replace("local-", ""));
    const q = LOCAL_QUESTIONS[idx];
    if (!q) return null;
    return {
      correct: selectedOriginalIndex === q.javob,
      correctOriginalIndex: q.javob,
      correctText: q.variantlar[q.javob] || "",
      explanation: q.izoh || "",
    };
  }

  if (!isDatabaseConfigured()) return null;

  const { data, error } = await supabaseAdmin
    .from("questions")
    .select("javob, variantlar, izoh")
    .eq("id", questionId)
    .single();

  if (error || !data) return null;
  const correctIdx = Number(data.javob);
  const options = Array.isArray(data.variantlar) ? data.variantlar : [];
  return {
    correct: selectedOriginalIndex === correctIdx,
    correctOriginalIndex: correctIdx,
    correctText: options[correctIdx] || "",
    explanation: data.izoh || "",
  };
}
