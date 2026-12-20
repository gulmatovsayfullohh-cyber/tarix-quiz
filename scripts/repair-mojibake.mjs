import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { repairSqlText, repairText } from "../lib/mojibake.mjs";

const seedFiles = [
  "lib/questionsLocal.ts",
  "supabase_bulk_import.sql",
];
const seedDirectories = ["seed", "seeds", "data"];
const databaseTables = [
  { name: "grades", key: "id" },
  { name: "topics", key: "id" },
  { name: "questions", key: "id" },
  { name: "users", key: "id" },
  { name: "results", key: "id" },
  { name: "league_matches", key: "id" },
  { name: "login_tokens", key: "token" },
  { name: "audit_log", key: "id" },
  { name: "admin_question_idempotency", key: "idempotency_key" },
  { name: "admin_question_audit", key: "id" },
];
const pageSize = 250;

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const separator = trimmed.indexOf("=");
    const name = trimmed.slice(0, separator).trim();
    if (!process.env[name]) {
      process.env[name] = trimmed.slice(separator + 1).trim();
    }
  }
}

function listSeedFiles() {
  const files = new Set(
    seedFiles
      .map((file) => path.join(process.cwd(), file))
      .filter((file) => fs.existsSync(file))
  );
  const walk = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) walk(fullPath);
      else if (/\.(?:json|csv|tsv|sql)$/i.test(entry.name)) files.add(fullPath);
    }
  };

  for (const directory of seedDirectories) {
    const fullPath = path.join(process.cwd(), directory);
    if (fs.existsSync(fullPath)) walk(fullPath);
  }

  return [...files];
}

function transformSeed(file, content) {
  return file.toLowerCase().endsWith(".sql")
    ? repairSqlText(content)
    : repairText(content);
}

function changedLines(before, after) {
  const oldLines = before.split(/\r?\n/);
  const newLines = after.split(/\r?\n/);
  const locations = [];
  for (let index = 0; index < Math.max(oldLines.length, newLines.length); index += 1) {
    if (oldLines[index] !== newLines[index]) locations.push(index + 1);
  }
  return locations;
}

function repairSeeds(write) {
  let changedFiles = 0;
  for (const file of listSeedFiles()) {
    const before = fs.readFileSync(file, "utf8");
    const after = transformSeed(file, before);
    if (before === after) continue;

    changedFiles += 1;
    const lineNumbers = changedLines(before, after);
    console.log(
      `Seed ${path.relative(process.cwd(), file)}: changed line(s) ${lineNumbers.join(", ")}${write ? " [written]" : " [dry run]"}`
    );
    if (write) fs.writeFileSync(file, after, "utf8");
  }
  return changedFiles;
}

function repairValue(value) {
  if (typeof value === "string") return repairText(value);
  if (Array.isArray(value)) return value.map(repairValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, repairValue(child)])
    );
  }
  return value;
}

async function repairDatabase(write) {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey || /placeholder/i.test(url) || /placeholder/i.test(serviceKey)) {
    throw new Error(
      "Database scan requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false },
  });
  let changedRows = 0;

  for (const table of databaseTables) {
    for (let offset = 0; ; offset += pageSize) {
      const { data: rows, error } = await supabase
        .from(table.name)
        .select("*")
        .range(offset, offset + pageSize - 1);
      if (error) {
        throw new Error(`Could not scan ${table.name}: ${error.message}`);
      }
      if (!rows || rows.length === 0) break;

      for (const row of rows) {
        const updates = {};
        for (const [column, value] of Object.entries(row)) {
          if (column === table.key) continue;
          const repaired = repairValue(value);
          if (JSON.stringify(value) !== JSON.stringify(repaired)) {
            updates[column] = repaired;
          }
        }
        if (Object.keys(updates).length === 0) continue;

        changedRows += 1;
        const rowId = String(row[table.key]);
        console.log(
          `${table.name}[${rowId}]: ${Object.keys(updates).join(", ")}${write ? " [written]" : " [dry run]"}`
        );
        if (write) {
          const { error: updateError } = await supabase
            .from(table.name)
            .update(updates)
            .eq(table.key, row[table.key]);
          if (updateError) {
            throw new Error(
              `Could not update ${table.name}[${rowId}]: ${updateError.message}`
            );
          }
        }
      }

      if (rows.length < pageSize) break;
    }
  }
  return changedRows;
}

export async function main(args = process.argv.slice(2)) {
  const write = args.includes("--write");
  const scanDatabase = args.includes("--database");
  const changedFiles = repairSeeds(write);
  const changedRows = scanDatabase ? await repairDatabase(write) : 0;
  console.log(
    `Mojibake report: ${changedFiles} seed file(s), ${changedRows} database row(s) require changes.`
  );
  if (!write) console.log("Dry run only. Re-run with --write to apply seed changes.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : "Mojibake repair failed.");
    process.exitCode = 1;
  });
}
