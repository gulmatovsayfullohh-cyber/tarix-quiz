import fs from "fs";
import path from "path";
import os from "os";
import { Question } from "@/types";

const TMP_FILE = path.join(os.tmpdir(), "top_history_questions_store.json");

let memoryCache: Question[] = [];

function readDiskCache(): Question[] {
  try {
    if (fs.existsSync(TMP_FILE)) {
      const data = fs.readFileSync(TMP_FILE, "utf-8");
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function writeDiskCache(items: Question[]) {
  try {
    fs.writeFileSync(TMP_FILE, JSON.stringify(items, null, 2), "utf-8");
  } catch {}
}

export function getServerQuestions(): Question[] {
  const disk = readDiskCache();
  const ids = new Set(disk.map((q) => q.id));
  const memoryExtra = memoryCache.filter((q) => !ids.has(q.id));
  memoryCache = [...disk, ...memoryExtra];
  return memoryCache;
}

export function saveServerQuestion(q: Question): Question {
  const current = getServerQuestions();
  const id = q.id || `server-q-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const saved: Question = { ...q, id };
  memoryCache = [...current.filter((item) => item.id !== id), saved];
  writeDiskCache(memoryCache);
  return saved;
}

export function updateServerQuestion(id: string, updates: Partial<Question>): Question | null {
  const current = getServerQuestions();
  const index = current.findIndex((item) => item.id === id);
  if (index === -1) return null;
  current[index] = { ...current[index], ...updates };
  memoryCache = [...current];
  writeDiskCache(memoryCache);
  return current[index];
}

export function removeServerQuestion(id: string): boolean {
  const current = getServerQuestions();
  memoryCache = current.filter((item) => item.id !== id);
  writeDiskCache(memoryCache);
  return true;
}
