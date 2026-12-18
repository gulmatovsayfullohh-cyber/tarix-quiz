import { supabaseAdmin } from "@/utils/supabase/admin";
import { LOCAL_QUESTIONS } from "@/lib/questionsLocal";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { AdminQuestionSchema } from "@/lib/question-validation";

function unauthorized() {
  return NextResponse.json({ error: "Ruxsat yo'q" }, { status: 401 });
}

// GET РІР‚вЂќ barcha savollarni olish
export async function GET(req: NextRequest) {
  if (!isAdminAuthenticated(req)) return unauthorized();

  try {
    const { data, error } = await supabaseAdmin.from("questions").select("*").order("fan");

    if (error) {
      console.error("Admin questions read failed:", error.message);
      return NextResponse.json(
        { error: "Savollar bazadan yuklanmadi." },
        { status: 503 },
      );
    }

    if (data && data.length > 0) return NextResponse.json(data);

    const fallbackWithId = LOCAL_QUESTIONS.map((q, idx) => ({
      ...q,
      id: `local-${idx}`,
      isLocal: true,
    }));
    return NextResponse.json(fallbackWithId);
  } catch (error) {
    console.error("Admin questions read failed:", error);
    return NextResponse.json(
      { error: "Savollar bazadan yuklanmadi." },
      { status: 503 },
    );
  }
}

// POST РІР‚вЂќ yangi savol qo'shish
export async function POST(req: NextRequest) {
  if (!isAdminAuthenticated(req)) return unauthorized();
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Savol ma'lumotlari noto'g'ri." }, { status: 400 });
  }

  const parsed = AdminQuestionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Savol ma'lumotlarini tekshiring.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const { data, error } = await supabaseAdmin.rpc("save_admin_question", {
    p_payload: parsed.data,
  });
  if (error) {
    console.error("Admin question save failed:", error.message);
    return NextResponse.json(
      { error: "Savol saqlanmadi. Baza bilan aloqani tekshiring va qayta urinib ko'ring." },
      { status: 503 },
    );
  }

  revalidatePath("/");
  revalidatePath("/[fan]", "page");
  revalidatePath("/[fan]/[mavzu]", "page");
  return NextResponse.json({ success: true, question: data });
}

// PUT РІР‚вЂќ savolni yangilash
export async function PUT(req: NextRequest) {
  if (!isAdminAuthenticated(req)) return unauthorized();
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Savol ma'lumotlari noto'g'ri." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || !("id" in body)) {
    return NextResponse.json({ error: "Savol identifikatori topilmadi." }, { status: 400 });
  }
  const { id } = body as { id: unknown };
  const parsed = AdminQuestionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Savol ma'lumotlarini tekshiring.", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const { idempotencyKey, ...question } = parsed.data;
  void idempotencyKey;

  if (String(id).startsWith("local-")) {
    const { data, error } = await supabaseAdmin.rpc("save_admin_question", {
      p_payload: parsed.data,
    });
    if (error) {
      console.error("Admin local question migration failed:", error.message);
      return NextResponse.json({ error: "Savol saqlanmadi." }, { status: 503 });
    }
    revalidatePath("/");
    return NextResponse.json({ success: true, question: data });
  }

  const { data, error } = await supabaseAdmin
    .from("questions")
    .update({ ...question, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) {
    console.error("Admin question update failed:", error.message);
    return NextResponse.json({ error: "Savol yangilanmadi." }, { status: 503 });
  }
  revalidatePath("/");
  revalidatePath("/[fan]", "page");
  revalidatePath("/[fan]/[mavzu]", "page");
  return NextResponse.json({ success: true, question: data });
}

// DELETE РІР‚вЂќ savolni o'chirish
export async function DELETE(req: NextRequest) {
  if (!isAdminAuthenticated(req)) return unauthorized();
  const body: unknown = await req.json().catch(() => null);
  const id = body && typeof body === "object" && "id" in body
    ? (body as { id: unknown }).id
    : undefined;
  if (typeof id !== "string" || !id) {
    return NextResponse.json({ error: "Savol identifikatori topilmadi." }, { status: 400 });
  }

  if (String(id).startsWith("local-")) {
    return NextResponse.json({ success: true });
  }

  const { error } = await supabaseAdmin
    .from("questions")
    .update({ deleted_at: new Date().toISOString(), status: "draft" })
    .eq("id", id);
  if (error) {
    console.error("Admin question delete failed:", error.message);
    return NextResponse.json({ error: "Savol o'chirilmadi." }, { status: 503 });
  }
  const { error: auditError } = await supabaseAdmin.from("admin_question_audit").insert({
    question_id: id,
    action: "deleted",
    actor: "admin",
  });
  if (auditError) console.error("Admin question delete audit failed:", auditError.message);
  revalidatePath("/");
  return NextResponse.json({ success: true });
}
