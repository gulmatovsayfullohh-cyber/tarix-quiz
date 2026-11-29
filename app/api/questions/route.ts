import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { LOCAL_QUESTIONS } from "@/lib/questionsLocal";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("questions")
      .select("*")
      .order("fan", { ascending: true });

    if (!error && Array.isArray(data) && data.length > 0) {
      return NextResponse.json(data);
    }
  } catch (err) {
    console.warn("Supabase fetch warning in /api/questions:", err);
  }

  // Supabase bo'sh yoki ulanmagan bo'lsa lokal savollarni qaytaradi
  const fallback = LOCAL_QUESTIONS.map((q, idx) => ({
    ...q,
    id: `local-${idx}`,
    isLocal: true,
  }));

  return NextResponse.json(fallback);
}
