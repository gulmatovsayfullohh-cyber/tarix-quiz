import { supabaseAdmin } from "@/utils/supabase/admin";
import { LOCAL_QUESTIONS } from "@/lib/questionsLocal";
import {
  getServerQuestions,
  saveServerQuestion,
  updateServerQuestion,
  removeServerQuestion,
} from "@/lib/serverStorage";
import { NextRequest, NextResponse } from "next/server";
import { Question } from "@/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0",
  "Pragma": "no-cache",
  "Expires": "0",
  "CDN-Cache-Control": "no-store",
  "Vercel-CDN-Cache-Control": "no-store",
};

function isAuthorized(req: NextRequest) {
  const session = req.cookies.get("admin_session")?.value;
  if (session && process.env.ADMIN_TOKEN) return session === process.env.ADMIN_TOKEN;
  const token = req.headers.get("x-admin-token");
  return Boolean(process.env.ADMIN_TOKEN && token === process.env.ADMIN_TOKEN);
}

function unauthorized() {
  return NextResponse.json({ error: "Ruxsat yo'q" }, { status: 401 });
}

function normalizeTopic(value: string) {
  return value
    .normalize("NFC")
    .trim()
    .toLocaleLowerCase("uz-UZ")
    .replace(/[ʻʼ`´’‘]/g, "'")
    .replace(/\s+/g, " ");
}

function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return Boolean(url && key && !url.includes("placeholder"));
}

// GET — barcha savollarni olish
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) return unauthorized();

  const customQuestions = getServerQuestions();
  let supabaseQuestions: Question[] = [];

  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabaseAdmin.from("questions").select("*").order("fan");
      if (!error && Array.isArray(data) && data.length > 0) {
        supabaseQuestions = data as Question[];
      }
    } catch (err) {
      console.warn("Supabase fetch failed in admin GET:", err);
    }
  }

  if (supabaseQuestions.length > 0) {
    const ids = new Set(supabaseQuestions.map((q) => q.id));
    const extra = customQuestions.filter((q) => !ids.has(q.id));
    return NextResponse.json([...supabaseQuestions, ...extra], { headers: NO_CACHE_HEADERS });
  }

  const fallbackWithId = LOCAL_QUESTIONS.map((q, idx) => ({
    ...q,
    id: `local-${idx}`,
    isLocal: true,
  }));

  const ids = new Set(fallbackWithId.map((q) => q.id));
  const extra = customQuestions.filter((q) => !ids.has(q.id));
  return NextResponse.json([...fallbackWithId, ...extra], { headers: NO_CACHE_HEADERS });
}

// POST — yangi savol qo'shish
export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) return unauthorized();
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Savol ma'lumotlari noto'g'ri." }, { status: 400 });
  }

  const fan = typeof body.fan === "string" ? body.fan.trim() : "";
  const mavzu = typeof body.mavzu === "string" ? body.mavzu.trim() : "";
  const savol = typeof body.savol === "string" ? body.savol.trim() : "";
  const variantlar = Array.isArray(body.variantlar)
    ? body.variantlar.map((value: unknown) => typeof value === "string" ? value.trim() : "")
    : [];
  const javob = Number(body.javob);
  const sinf = Number(body.sinf || 8);

  if (!fan || !mavzu || !savol) {
    return NextResponse.json({ error: "Fan, mavzu va savol matnini to'ldiring." }, { status: 400 });
  }
  if (variantlar.length !== 4 || variantlar.some((value: string) => !value)) {
    return NextResponse.json({ error: "Barcha 4 ta javob variantini to'ldiring." }, { status: 400 });
  }
  if (!Number.isInteger(javob) || javob < 0 || javob > 3 || !Number.isInteger(sinf)) {
    return NextResponse.json({ error: "To'g'ri javob yoki sinf tanlovi noto'g'ri." }, { status: 400 });
  }

  let finalMavzu = mavzu;
  if (isSupabaseConfigured()) {
    try {
      const { data: existing } = await supabaseAdmin
        .from("questions")
        .select("mavzu")
        .eq("fan", fan)
        .eq("sinf", sinf);
      const matching = existing?.find((row) => normalizeTopic(row.mavzu) === normalizeTopic(mavzu));
      if (matching?.mavzu) finalMavzu = matching.mavzu;
    } catch {}
  }

  const newQuestion: Question = {
    fan,
    mavzu: finalMavzu,
    savol,
    variantlar,
    javob,
    izoh: typeof body.izoh === "string" ? body.izoh.trim() : "",
    sinf,
  };

  // Har doim server storage'ga saqlanadi
  const serverSaved = saveServerQuestion(newQuestion);

  // Supabase sozlangan bo'lsa unga ham yozishga urinadi
  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabaseAdmin
        .from("questions")
        .insert([newQuestion])
        .select()
        .single();
      if (!error && data) {
        return NextResponse.json({ success: true, question: data });
      }
    } catch (err) {
      console.warn("Supabase insert error (using server storage fallback):", err);
    }
  }

  return NextResponse.json({ success: true, question: serverSaved });
}

// PUT — savolni yangilash
export async function PUT(req: NextRequest) {
  if (!isAuthorized(req)) return unauthorized();
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Ma'lumot noto'g'ri" }, { status: 400 });
  const { id, isLocal, ...rest } = body;

  if (id) {
    updateServerQuestion(String(id), rest);
  }

  if (isSupabaseConfigured()) {
    try {
      if (String(id).startsWith("local-") || String(id).startsWith("server-q-")) {
        const { data, error } = await supabaseAdmin.from("questions").insert([rest]).select().single();
        if (!error && data) return NextResponse.json({ success: true, question: data });
      } else {
        const { error } = await supabaseAdmin.from("questions").update(rest).eq("id", id);
        if (!error) return NextResponse.json({ success: true });
      }
    } catch (err) {
      console.warn("Supabase update error:", err);
    }
  }

  return NextResponse.json({ success: true });
}

// DELETE — savolni o'chirish
export async function DELETE(req: NextRequest) {
  if (!isAuthorized(req)) return unauthorized();
  const body = await req.json().catch(() => null);
  const id = body?.id;
  if (!id) return NextResponse.json({ error: "ID topilmadi" }, { status: 400 });

  removeServerQuestion(String(id));

  if (isSupabaseConfigured() && !String(id).startsWith("local-") && !String(id).startsWith("server-q-")) {
    try {
      await supabaseAdmin.from("questions").delete().eq("id", id);
    } catch (err) {
      console.warn("Supabase delete error:", err);
    }
  }

  return NextResponse.json({ success: true });
}
