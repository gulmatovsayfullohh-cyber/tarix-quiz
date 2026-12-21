import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminServer } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { revalidatePath, revalidateTag } from "next/cache";

const BulkSchema = z.object({
  grade: z.number().int().min(5).max(11),
  subject: z.string().trim().min(1).max(120),
  topic: z.string().trim().min(1).max(200),
  language: z.enum(["uz", "ru", "en"]).default("uz"),
  text: z.string().trim().min(1).max(100000),
});

function parseBulk(text: string) {
  const blocks = text.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean);
  return blocks.map((block, index) => {
    const lines = block.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const question = lines[0]?.replace(/[?？]\s*$/, "").trim();
    const options: string[] = [];
    let correct = -1;
    let explanation = "";
    for (const line of lines.slice(1)) {
      const option = line.match(/^([ABCD])\)\s*(.+)$/i);
      if (option) options["ABCD".indexOf(option[1].toUpperCase())] = option[2].trim();
      const answer = line.match(/^Answer\s*:\s*([ABCD])$/i);
      if (answer) correct = "ABCD".indexOf(answer[1].toUpperCase());
      const izoh = line.match(/^Explanation\s*:\s*(.+)$/i);
      if (izoh) explanation = izoh[1].trim();
    }
    const errors: string[] = [];
    if (!question || question.length < 10) errors.push("Question must have at least 10 characters");
    if (options.length !== 4 || options.some((option) => !option)) errors.push("Four options A-D are required");
    if (correct < 0) errors.push("Answer must be A, B, C or D");
    if (options.length === 4 && new Set(options.map((option) => option.normalize("NFC").trim().toLowerCase())).size !== 4) {
      errors.push("Options must be different");
    }
    return { row: index + 1, savol: question ? `${question}?` : "", variantlar: options, javob: correct, izoh: explanation, errors };
  });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminServer(req))) return NextResponse.json({ error: "Access denied" }, { status: 401 });
  const ip = getClientIp(req.headers);
  if (!checkRateLimit(`admin-bulk:${ip}`, 10, 60_000).allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }
  if (!isDatabaseConfigured()) return NextResponse.json({ error: "Database is not configured" }, { status: 503 });
  const parsed = BulkSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid bulk import payload", details: parsed.error.flatten() }, { status: 400 });

  const preview = parseBulk(parsed.data.text);
  if (new URL(req.url).searchParams.get("preview") === "1") {
    return NextResponse.json({ preview });
  }

  const valid = preview.filter((row) => row.errors.length === 0);
  if (!valid.length) return NextResponse.json({ imported: 0, skipped: preview.length, preview });

  const { data: topic } = await supabaseAdmin
    .from("topics")
    .upsert({
      grade: parsed.data.grade,
      subject: parsed.data.subject,
      title: parsed.data.topic,
    }, { onConflict: "grade,subject,title" })
    .select("id")
    .single();

  const rows = valid.map((row) => ({
    fan: parsed.data.subject,
    mavzu: parsed.data.topic,
    topic_id: topic?.id || null,
    savol: row.savol,
    variantlar: row.variantlar,
    javob: row.javob,
    izoh: row.izoh,
    sinf: parsed.data.grade,
    lang: parsed.data.language,
    language: parsed.data.language,
    status: "published",
  }));

  const { error } = await supabaseAdmin.from("questions").insert(rows);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  revalidatePath("/grades");
  revalidatePath("/quiz");
  revalidateTag("public-questions", "default");
  return NextResponse.json({ imported: rows.length, skipped: preview.length - rows.length, preview });
}
