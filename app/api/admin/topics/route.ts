import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isAdminServer } from "@/lib/auth";
import { getTopicsFromDb, isDatabaseConfigured } from "@/lib/db";
import { getMissingSupabaseEnv } from "@/lib/supabase-config";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { revalidatePath, revalidateTag } from "next/cache";

export const dynamic = "force-dynamic";

const TopicLinkSchema = z.object({
  platform: z.enum(["solo", "kahoot", "blooket", "gimkit", "bamboozle"]),
  difficulty: z.enum(["easy", "medium", "hard"]),
  variant: z.number().int().min(1).max(3),
  url: z.string().trim().url().max(1000).refine((value) => {
    const protocol = new URL(value).protocol;
    return protocol === "http:" || protocol === "https:";
  }, "Must be a valid http(s) URL"),
}).transform((link) => link.platform === "bamboozle"
  ? { ...link, difficulty: "easy" as const }
  : { ...link, variant: 1 });

const TopicSchema = z.object({
  grade: z.number().int().min(5).max(11),
  subject: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(200),
  links: z.array(TopicLinkSchema).max(45).optional().default([]).superRefine((links, context) => {
    const slots = new Set<string>();
    links.forEach((link, index) => {
      const key = `${link.platform}:${link.difficulty}:${link.variant}`;
      if (slots.has(key)) {
        context.addIssue({
          code: "custom",
          path: [index, "variant"],
          message: "This platform, difficulty, and variant already has a URL",
        });
      }
      slots.add(key);
    });
  }),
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
      {
        error: parsed.error.issues[0]?.message || "Invalid topic data",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const { links, ...payload } = parsed.data;
  const { data, error } = await supabaseAdmin
    .from("topics")
    .upsert(
      {
        ...payload,
        kahoot_url: "",
        blooket_url: "",
        gimkit_url: "",
        bamboozle_url: "",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "grade,subject,title" }
    )
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const existingLinksResult = await supabaseAdmin
    .from("topic_links")
    .select("id")
    .eq("topic_id", data.id);
  if (existingLinksResult.error) {
    return NextResponse.json({ error: existingLinksResult.error.message }, { status: 500 });
  }

  let savedLinkIds: string[] = [];
  if (links.length > 0) {
    const { data: savedLinks, error: linksError } = await supabaseAdmin
      .from("topic_links")
      .upsert(
        links.map((link) => ({
          ...link,
          topic_id: data.id,
          updated_at: new Date().toISOString(),
        })),
        { onConflict: "topic_id,platform,difficulty,variant" }
      )
      .select("id");

    if (linksError) {
      return NextResponse.json({ error: linksError.message }, { status: 500 });
    }
    savedLinkIds = (savedLinks || []).map((link) => link.id);
  }

  const existingLinkIds = (existingLinksResult.data || []).map((link) => link.id);
  const staleLinkIds = existingLinkIds.filter((linkId) => !savedLinkIds.includes(linkId));
  if (staleLinkIds.length > 0) {
    const { error: deleteError } = await supabaseAdmin
      .from("topic_links")
      .delete()
      .in("id", staleLinkIds);
    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }
  }

  revalidatePath("/grades");
  revalidatePath("/league");
  revalidatePath("/league/pro");
  revalidatePath("/league/free");
  revalidateTag("public-questions", "default");
  return NextResponse.json({ success: true, topic: { ...payload, id: data.id, links } });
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
  revalidatePath("/league");
  revalidatePath("/league/pro");
  revalidatePath("/league/free");
  revalidateTag("public-questions", "default");
  return NextResponse.json({ success: true });
}
