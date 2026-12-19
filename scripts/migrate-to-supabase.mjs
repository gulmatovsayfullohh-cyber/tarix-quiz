/**
 * One-time migration script: imports default questions from lib/questionsLocal.ts
 * (and optional JSON export file passed via --file=path.json) into Supabase Postgres.
 *
 * Usage:
 *   npm run migrate
 *   node scripts/migrate-to-supabase.mjs --file=exported-questions.json
 */
import fs from "fs";
import path from "path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const idx = trimmed.indexOf("=");
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

function parseQuestionsLocal() {
  const file = fs.readFileSync(path.join(process.cwd(), "lib", "questionsLocal.ts"), "utf8");
  const match = file.match(/export const LOCAL_QUESTIONS[^=]*=\s*(\[[\s\S]*\]);/);
  if (!match) throw new Error("Could not parse LOCAL_QUESTIONS from lib/questionsLocal.ts");
  // Evaluate the JS array literal safely in an isolated Function
  return new Function(`return ${match[1]}`)();
}

async function main() {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || url.includes("placeholder") || key.includes("placeholder")) {
    console.error("❌ Set real NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.");
    process.exit(1);
  }

  const supabase = createClient(url, key);
  let questions = parseQuestionsLocal();

  const fileArg = process.argv.find((a) => a.startsWith("--file="));
  if (fileArg) {
    const extraPath = path.resolve(fileArg.replace("--file=", ""));
    if (fs.existsSync(extraPath)) {
      const extra = JSON.parse(fs.readFileSync(extraPath, "utf8"));
      if (Array.isArray(extra)) questions = [...questions, ...extra];
    }
  }

  console.log(`Found ${questions.length} questions to migrate...`);

  // 1. Upsert topics
  const topicsMap = new Map();
  for (const q of questions) {
    const grade = Number(q.sinf || 8);
    const k = `${grade}::${q.fan}::${q.mavzu}`;
    if (!topicsMap.has(k)) {
      topicsMap.set(k, { grade, subject: q.fan, title: q.mavzu });
    }
  }

  const { data: topicRows, error: topicErr } = await supabase
    .from("topics")
    .upsert(Array.from(topicsMap.values()), { onConflict: "grade,subject,title" })
    .select("id, grade, subject, title");

  if (topicErr) {
    console.error("❌ Topics upsert failed:", topicErr.message);
    process.exit(1);
  }

  const topicIdMap = new Map();
  for (const row of topicRows || []) {
    topicIdMap.set(`${row.grade}::${row.subject}::${row.title}`, row.id);
  }

  // 2. Skip already-imported questions by savol text
  const { data: existing } = await supabase.from("questions").select("savol");
  const existingSet = new Set((existing || []).map((r) => r.savol));

  const toInsert = questions
    .filter((q) => q.savol && !existingSet.has(q.savol))
    .map((q) => ({
      topic_id: topicIdMap.get(`${Number(q.sinf || 8)}::${q.fan}::${q.mavzu}`) || null,
      fan: q.fan,
      mavzu: q.mavzu,
      savol: q.savol,
      variantlar: q.variantlar,
      javob: Number(q.javob),
      izoh: q.izoh || "",
      sinf: Number(q.sinf || 8),
      lang: q.lang || "uz",
      status: "published",
      deleted_at: null,
    }));

  if (toInsert.length === 0) {
    console.log("✅ All questions are already present in Supabase. Nothing to insert.");
    return;
  }

  const { error: insertErr } = await supabase.from("questions").insert(toInsert);
  if (insertErr) {
    console.error("❌ Question insert failed:", insertErr.message);
    process.exit(1);
  }

  console.log(`✅ Successfully migrated ${toInsert.length} questions and ${topicRows.length} topics!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
