import { supabaseAdmin } from "@/utils/supabase/admin";
import { LOCAL_QUESTIONS } from "@/lib/questionsLocal";
import { NextRequest, NextResponse } from "next/server";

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

// GET — barcha savollarni olish
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) return unauthorized();

  try {
    const { data, error } = await supabaseAdmin.from("questions").select("*").order("fan");

    // Agar Supabase'da savollar bo'lsa ularni qaytaramiz
    if (!error && Array.isArray(data) && data.length > 0) {
      return NextResponse.json(data);
    }
  } catch (err) {
    console.warn("GET /api/admin/questions warning:", err);
  }

  // Agar Supabase bo'sh yoki xato bo'lsa, LOCAL_QUESTIONS ni qaytaramiz
  const fallbackWithId = LOCAL_QUESTIONS.map((q, idx) => ({
    ...q,
    id: `local-${idx}`,
    isLocal: true,
  }));

  return NextResponse.json(fallbackWithId);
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
  try {
    const { data: existing } = await supabaseAdmin
      .from("questions")
      .select("mavzu")
      .eq("fan", fan)
      .eq("sinf", sinf);
    const matching = existing?.find((row) => normalizeTopic(row.mavzu) === normalizeTopic(mavzu));
    if (matching?.mavzu) finalMavzu = matching.mavzu;
  } catch {}

  const savedQuestion = {
    fan,
    mavzu: finalMavzu,
    savol,
    variantlar,
    javob,
    izoh: typeof body.izoh === "string" ? body.izoh.trim() : "",
    sinf,
  };

  try {
    const { data, error } = await supabaseAdmin.from("questions").insert([savedQuestion]).select().single();
    if (error) {
      return NextResponse.json(
        {
          error: `Supabase'ga saqlanmadi: ${error.message}. Vercel Environment Variables'da Supabase sozlamalarini tekshiring.`,
        },
        { status: 500 }
      );
    }
    return NextResponse.json({ success: true, question: data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Server ulanishida xatolik";
    return NextResponse.json(
      {
        error: `Supabase ulanishida xatolik: ${message}. Vercel'da NEXT_PUBLIC_SUPABASE_URL va SUPABASE_SERVICE_ROLE_KEY ni sozlang.`,
      },
      { status: 500 }
    );
  }
}

// PUT — savolni yangilash
export async function PUT(req: NextRequest) {
  if (!isAuthorized(req)) return unauthorized();
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Ma'lumot noto'g'ri" }, { status: 400 });
  const { id, isLocal, ...rest } = body;

  try {
    if (String(id).startsWith("local-")) {
      const { data, error } = await supabaseAdmin.from("questions").insert([rest]).select().single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true, question: data });
    }

    const { error } = await supabaseAdmin.from("questions").update(rest).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Xatolik yuz berdi";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// DELETE — savolni o'chirish
export async function DELETE(req: NextRequest) {
  if (!isAuthorized(req)) return unauthorized();
  const body = await req.json().catch(() => null);
  const id = body?.id;
  if (!id) return NextResponse.json({ error: "ID topilmadi" }, { status: 400 });

  if (String(id).startsWith("local-")) {
    return NextResponse.json({ success: true });
  }

  try {
    const { error } = await supabaseAdmin.from("questions").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Xatolik yuz berdi";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
