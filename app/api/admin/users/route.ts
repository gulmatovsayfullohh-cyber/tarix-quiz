import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminServer } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { supabaseAdmin } from "@/utils/supabase/admin";

export async function GET(req: NextRequest) {
  if (!(await isAdminServer(req))) return NextResponse.json({ error: "Access denied" }, { status: 401 });
  if (!isDatabaseConfigured()) return NextResponse.json({ users: [] });
  const { data, error } = await supabaseAdmin
    .from("users")
    .select("telegram_id, username, first_name, role, points, language, created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ users: data || [] });
}

export async function PATCH(req: NextRequest) {
  if (!(await isAdminServer(req))) return NextResponse.json({ error: "Access denied" }, { status: 401 });
  const parsed = z.object({
    telegramId: z.string().min(1).max(100),
    role: z.enum(["student", "teacher", "admin"]),
  }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid role payload" }, { status: 400 });
  const { error } = await supabaseAdmin
    .from("users")
    .update({ role: parsed.data.role, updated_at: new Date().toISOString() })
    .eq("telegram_id", parsed.data.telegramId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
