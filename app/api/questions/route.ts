import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { LOCAL_QUESTIONS } from "@/lib/questionsLocal";
import { getServerQuestions } from "@/lib/serverStorage";
import { Question } from "@/types";

export const dynamic = "force-dynamic";

function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return Boolean(url && key && !url.includes("placeholder"));
}

export async function GET() {
  const customQuestions = getServerQuestions();
  let supabaseQuestions: Question[] = [];

  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabaseAdmin
        .from("questions")
        .select("*")
        .order("fan", { ascending: true });

      if (!error && Array.isArray(data) && data.length > 0) {
        supabaseQuestions = data as Question[];
      }
    } catch (err) {
      console.warn("Supabase fetch warning in /api/questions:", err);
    }
  }

  if (supabaseQuestions.length > 0) {
    const ids = new Set(supabaseQuestions.map((q) => q.id));
    const extra = customQuestions.filter((q) => !ids.has(q.id));
    return NextResponse.json([...supabaseQuestions, ...extra]);
  }

  const fallback = LOCAL_QUESTIONS.map((q, idx) => ({
    ...q,
    id: `local-${idx}`,
    isLocal: true,
  }));

  const ids = new Set(fallback.map((q) => q.id));
  const extra = customQuestions.filter((q) => !ids.has(q.id));

  return NextResponse.json([...fallback, ...extra]);
}
