import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isAdminServer } from "@/lib/auth";
import { getTopicsFromDb, isDatabaseConfigured } from "@/lib/db";
import { getMissingSupabaseEnv } from "@/lib/supabase-config";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { revalidatePath, revalidateTag } from "next/cache";

export const dynamic = "force-dynamic";

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https?:\/\//i.test(v), "Must be a valid http(s) URL")
  .optional()
  .default("");

const TopicSchema = z.object({
  id: z.string().optional(),
  grade: z.number().int().min(5).max(11),
  subject: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(200),
  kahoot_url: optionalUrl,
  blooket_url: optionalUrl,
  gimkit_url: optionalUrl,
  bamboozle_url: optionalUrl,
});

export async function GET(req: NextRequest) {
  if (!(await isAdminServer(req))) {
    return NextResponse.json({ error: "Access denied" }, { status: 401 });
  }
  const topics = await getTopicsFromDb();
  return NextResponse.json({
    dbConfigured: isDatabaseConfigured(),
    missingEnv: getMissingSupabaseEnv(),
    topics,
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
        error: `Database is not configured. Missing: ${getMissingSupabaseEnv().join(", ")}.`,
        missingEnv: getMissingSupabaseEnv(),
      },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = TopicSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid topic data", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { id: _id, ...payload } = parsed.data;
  const { data, error } = await supabaseAdmin
    .from("topics")
    .upsert(
      { ...payload, updated_at: new Date().toISOString() },
      { onConflict: "grade,subject,title" }
    )
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  revalidatePath("/grades");
  revalidateTag("public-questions", "default");
  return NextResponse.json({ success: true, topic: data });
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdminServer(req))) {
    return NextResponse.json({ error: "Access denied" }, { status: 401 });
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
  const body = await req.json().catch(() => null);
  const parsed = z.object({ id: z.string().min(1) }).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Topic id required" }, { status: 400 });
  }
  const { error } = await supabaseAdmin
    .from("topics")
    .delete()
    .eq("id", parsed.data.id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  revalidatePath("/grades");
  revalidateTag("public-questions", "default");
  return NextResponse.json({ success: true });
}
