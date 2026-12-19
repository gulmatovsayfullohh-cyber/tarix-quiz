import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isAdminServer } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { LOCAL_QUESTIONS } from "@/lib/questionsLocal";
import { revalidatePath, revalidateTag } from "next/cache";

export const dynamic = "force-dynamic";

const QuestionSchema = z.object({
  id: z.string().optional(),
  idempotencyKey: z.string().uuid().optional(),
  fan: z.string().trim().min(1).max(120),
  mavzu: z.string().trim().min(1).max(200),
  savol: z.string().trim().min(10).max(2000),
  variantlar: z.array(z.string().trim().min(1).max(300)).length(4).superRefine((answers, context) => {
    const normalized = answers.map((answer) => answer.normalize("NFC").trim().toLocaleLowerCase().replace(/\s+/g, " "));
    if (new Set(normalized).size !== 4) {
      context.addIssue({ code: "custom", message: "Answers must be different" });
    }
  }),
  javob: z.number().int().min(0).max(3),
  izoh: z.string().trim().max(1000).optional().default(""),
  sinf: z.number().int().min(5).max(11).default(8),
  lang: z.enum(["uz", "ru", "en"]).optional().default("uz"),
  status: z.enum(["draft", "published"]).optional().default("published"),
});

export async function GET(req: NextRequest) {
  if (!(await isAdminServer(req))) {
    return NextResponse.json({ error: "Access denied" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    const fallback = LOCAL_QUESTIONS.map((q, idx) => ({
      ...q,
      id: `local-${idx}`,
      sinf: q.sinf || 8,
      lang: "uz",
      isLocal: true,
    }));
    return NextResponse.json({
      dbConfigured: false,
      questions: fallback,
    });
  }

  const { data, error } = await supabaseAdmin
    .from("questions")
    .select("*")
    .order("sinf", { ascending: true })
    .order("fan", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    dbConfigured: true,
    questions: data || [],
  });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminServer(req))) {
    return NextResponse.json({ error: "Access denied" }, { status: 401 });
  }
  const ip = getClientIp(req.headers);
  if (!checkRateLimit(`admin-write:${ip}`, 60, 60 * 1000).allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Database is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
      },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => null);
  if (body?.action === "restore" && typeof body.id === "string") {
    const { data, error } = await supabaseAdmin
      .from("questions")
      .update({ deleted_at: null, status: "published", updated_at: new Date().toISOString() })
      .eq("id", body.id)
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await supabaseAdmin.from("audit_log").insert({ action: "restored", entity_type: "question", entity_id: body.id });
    revalidatePath("/grades");
    revalidateTag("public-questions", "default");
    return NextResponse.json({ success: true, question: data });
  }
  if (body?.action === "duplicate" && typeof body.id === "string") {
    const { data: source, error: sourceError } = await supabaseAdmin
      .from("questions")
      .select("*")
      .eq("id", body.id)
      .single();
    if (sourceError || !source) return NextResponse.json({ error: "Question not found" }, { status: 404 });
    const { id: _id, created_at: _created, updated_at: _updated, deleted_at: _deleted, ...copy } = source;
    const { data, error } = await supabaseAdmin
      .from("questions")
      .insert({ ...copy, savol: `${copy.savol} (copy)`, status: "draft", deleted_at: null })
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await supabaseAdmin.from("audit_log").insert({ action: "duplicated", entity_type: "question", entity_id: String(data.id) });
    return NextResponse.json({ success: true, question: data });
  }
  const parsed = QuestionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid question fields", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { id: _id, idempotencyKey, ...payload } = parsed.data;

  if (idempotencyKey) {
    const { data: existing } = await supabaseAdmin
      .from("admin_question_idempotency")
      .select("question_id")
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();
    if (existing?.question_id) {
      const { data: existingQuestion } = await supabaseAdmin
        .from("questions")
        .select("*")
        .eq("id", existing.question_id)
        .maybeSingle();
      return NextResponse.json({ success: true, question: existingQuestion, duplicatePrevented: true });
    }
  }

  // Ensure topic exists in topics table
  const { data: topicRow } = await supabaseAdmin
    .from("topics")
    .upsert(
      {
        grade: payload.sinf,
        subject: payload.fan,
        title: payload.mavzu,
      },
      { onConflict: "grade,subject,title" }
    )
    .select("id")
    .single();

  const { data, error } = await supabaseAdmin
    .from("questions")
    .insert([{
      ...payload,
      topic_id: topicRow?.id || null,
      language: payload.lang,
    }])
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (idempotencyKey && data?.id) {
    await supabaseAdmin.from("admin_question_idempotency").insert({
      idempotency_key: idempotencyKey,
      question_id: String(data.id),
    });
  }
  await supabaseAdmin.from("audit_log").insert({
    action: "created",
    entity_type: "question",
    entity_id: String(data?.id || ""),
  });
  revalidatePath("/grades");
  revalidatePath("/quiz");
  revalidateTag("public-questions", "default");
  return NextResponse.json({ success: true, question: data });
}

export async function PUT(req: NextRequest) {
  if (!(await isAdminServer(req))) {
    return NextResponse.json({ error: "Access denied" }, { status: 401 });
  }
  const ip = getClientIp(req.headers);
  if (!checkRateLimit(`admin-write:${ip}`, 60, 60 * 1000).allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = QuestionSchema.extend({ id: z.string().min(1) }).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid question payload" }, { status: 400 });
  }

  const { id, ...rest } = parsed.data;
  await supabaseAdmin.from("questions").update({ updated_at: new Date().toISOString() }).eq("id", id);
  const { data, error } = await supabaseAdmin
    .from("questions")
    .update(rest)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  revalidatePath("/grades");
  revalidatePath("/quiz");
  revalidateTag("public-questions", "default");
  return NextResponse.json({ success: true, question: data });
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdminServer(req))) {
    return NextResponse.json({ error: "Access denied" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = z.object({ id: z.string().min(1) }).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Question id is required" }, { status: 400 });
  }

  const { error } = await supabaseAdmin
    .from("questions")
    .update({ deleted_at: new Date().toISOString(), status: "draft" })
    .eq("id", parsed.data.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  revalidatePath("/grades");
  revalidatePath("/quiz");
  revalidateTag("public-questions", "default");
  return NextResponse.json({ success: true });
}
