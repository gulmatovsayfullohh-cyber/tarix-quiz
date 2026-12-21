import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { LOCAL_QUESTIONS } from "@/lib/questionsLocal";
import { isAdminServer } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { revalidatePath, revalidateTag } from "next/cache";

export async function POST(req: NextRequest) {
  if (!(await isAdminServer(req))) {
    return NextResponse.json({ error: "Access denied" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  // 1. Upsert all unique topics
  const uniqueTopics = new Map<string, { grade: number; subject: string; title: string }>();
  for (const q of LOCAL_QUESTIONS) {
    const grade = q.sinf || 8;
    const key = `${grade}::${q.fan}::${q.mavzu}`;
    if (!uniqueTopics.has(key)) {
      uniqueTopics.set(key, { grade, subject: q.fan, title: q.mavzu });
    }
  }

  const { data: topicRows, error: topicError } = await supabaseAdmin
    .from("topics")
    .upsert(Array.from(uniqueTopics.values()), {
      onConflict: "grade,subject,title",
    })
    .select("id, grade, subject, title");

  if (topicError) {
    return NextResponse.json({ error: topicError.message }, { status: 500 });
  }

  const topicIdMap = new Map<string, string>();
  for (const row of topicRows || []) {
    topicIdMap.set(`${row.grade}::${row.subject}::${row.title}`, row.id);
  }

  // 2. Check existing questions to avoid duplicates
  const { data: existing } = await supabaseAdmin
    .from("questions")
    .select("savol");
  const existingSet = new Set((existing || []).map((r) => r.savol));

  const toInsert = LOCAL_QUESTIONS.filter((q) => !existingSet.has(q.savol)).map(
    (q) => ({
      topic_id: topicIdMap.get(`${q.sinf || 8}::${q.fan}::${q.mavzu}`) || null,
      fan: q.fan,
      mavzu: q.mavzu,
      savol: q.savol,
      variantlar: q.variantlar,
      javob: q.javob,
      izoh: q.izoh || "",
      sinf: q.sinf || 8,
      lang: "uz",
    })
  );

  if (toInsert.length === 0) {
    return NextResponse.json({
      success: true,
      inserted: 0,
      message: "All default questions are already in the database.",
    });
  }

  const { error } = await supabaseAdmin.from("questions").insert(toInsert);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePath("/grades");
  revalidatePath("/quiz");
  revalidateTag("public-questions", "default");

  return NextResponse.json({
    success: true,
    inserted: toInsert.length,
    message: `${toInsert.length} questions imported successfully.`,
  });
}
