import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isAdminServer } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { getMissingSupabaseEnv } from "@/lib/supabase-config";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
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
    return NextResponse.json({
      dbConfigured: false,
      missingEnv: getMissingSupabaseEnv(),
      questions: [],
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
    missingEnv: [],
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
  const body = await req.json().catch(() => null);
  if (body?.action !== "restore" || typeof body.id !== "string") {
    return NextResponse.json(
      { error: "Adding questions is disabled. Manage topic links instead." },
      { status: 403 }
    );
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error: `Database is not configured. Missing: ${getMissingSupabaseEnv().join(", ")}.`,
        missingEnv: getMissingSupabaseEnv(),
      },
      { status: 503 }
    );
  }
  const { data, error } = await supabaseAdmin
    .from("questions")
    .update({ deleted_at: null, status: "published", updated_at: new Date().toISOString() })
    .eq("id", body.id)
    .select()
    .single();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  await supabaseAdmin.from("audit_log").insert({ action: "restored", entity_type: "question", entity_id: body.id });
  revalidatePath("/grades");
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
