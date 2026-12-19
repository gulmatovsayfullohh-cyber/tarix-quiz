import { supabaseAdmin } from "@/utils/supabase/admin";
import { LOCAL_QUESTIONS } from "@/lib/questionsLocal";
import { isSameText, normalizeKey } from "@/lib/curriculum";
import { getMissingSupabaseEnv } from "@/lib/supabase-config";
import type { PublicQuestion, Question, Topic } from "@/types";

export function isDatabaseConfigured(): boolean {
  return getMissingSupabaseEnv().length === 0;
}

function localQuestionsWithIds(): Question[] {
  return LOCAL_QUESTIONS.map((q, idx) => ({
    ...q,
    id: `local-${idx}`,
    sinf: q.sinf || 8,
    lang: q.lang || "uz",
    isLocal: true,
  }));
}

export async function getTopicsFromDb(filters?: {
  grade?: number;
  subject?: string;
}): Promise<Topic[]> {
  if (isDatabaseConfigured()) {
    try {
      let topicQuery = supabaseAdmin
        .from("topics")
        .select("*")
        .order("grade", { ascending: true })
        .order("title", { ascending: true });

      if (filters?.grade) topicQuery = topicQuery.eq("grade", filters.grade);

      const [
        { data: topicsData, error: topicsError },
        { data: qData, error: questionsError },
      ] =
        await Promise.all([
          topicQuery,
          supabaseAdmin.from("questions").select("sinf, fan, mavzu"),
        ]);

      if (topicsError) throw topicsError;
      if (questionsError) throw questionsError;
      if (Array.isArray(topicsData) && Array.isArray(qData)) {
        const countMap = new Map<string, number>();
        if (Array.isArray(qData)) {
          for (const row of qData) {
            const key = `${row.sinf || 8}::${normalizeKey(row.fan)}::${normalizeKey(row.mavzu)}`;
            countMap.set(key, (countMap.get(key) || 0) + 1);
          }
        }

        const result: Topic[] = [];
        const seen = new Set<string>();

        for (const t of topicsData) {
          if (filters?.subject && !isSameText(t.subject, filters.subject)) continue;
          const key = `${t.grade}::${normalizeKey(t.subject)}::${normalizeKey(t.title)}`;
          seen.add(key);
          result.push({
            id: t.id,
            grade: t.grade,
            subject: t.subject,
            title: t.title,
            kahoot_url: t.kahoot_url || "",
            blooket_url: t.blooket_url || "",
            gimkit_url: t.gimkit_url || "",
            bamboozle_url: t.bamboozle_url || "",
            questionCount: countMap.get(key) || 0,
          });
        }

        // Include any topics that exist in questions table but not yet in topics table
        if (Array.isArray(qData)) {
          for (const row of qData) {
            const grade = row.sinf || 8;
            if (filters?.grade && grade !== filters.grade) continue;
            if (filters?.subject && !isSameText(row.fan, filters.subject)) continue;
            const key = `${grade}::${normalizeKey(row.fan)}::${normalizeKey(row.mavzu)}`;
            if (!seen.has(key)) {
              seen.add(key);
              result.push({
                grade,
                subject: row.fan,
                title: row.mavzu,
                questionCount: countMap.get(key) || 0,
              });
            }
          }
        }

        return result;
      }
      return [];
    } catch (err) {
      console.warn("Supabase getTopicsFromDb fallback:", err);
    }
  } else {
    return [];
  }

  // Use local data only when a configured database query fails.
  const local = localQuestionsWithIds();
  const map = new Map<string, Topic>();
  for (const q of local) {
    const grade = q.sinf || 8;
    if (filters?.grade && grade !== filters.grade) continue;
    if (filters?.subject && !isSameText(q.fan, filters.subject)) continue;
    const key = `${grade}::${normalizeKey(q.fan)}::${normalizeKey(q.mavzu)}`;
    const existing = map.get(key);
    if (existing) {
      existing.questionCount = (existing.questionCount || 0) + 1;
    } else {
      map.set(key, {
        grade,
        subject: q.fan,
        title: q.mavzu,
        questionCount: 1,
      });
    }
  }
  return Array.from(map.values());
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
      console.warn("Supabase getPublicQuestionsByTopic fallback:", err);
    }
  } else {
    return { questions: [], total: 0 };
  }

  // Use local data only when a configured database query fails.
  const matched = localQuestionsWithIds().filter(
    (q) =>
      (q.sinf || 8) === params.grade &&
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
