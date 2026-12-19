import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isAdminServer } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { getCurrentUserSession } from "@/lib/auth";

const ResultSchema = z.object({
  fan: z.string().min(1).max(120),
  mavzu: z.string().min(1).max(200),
  grade: z.number().int().min(5).max(11).optional().default(8),
  score: z.number().int().min(0).max(500),
  total: z.number().int().min(1).max(500),
  time_spent: z.number().int().min(0).max(86400).optional().default(0),
  mode: z.string().max(40).optional().default("solo"),
});

export async function GET(req: NextRequest) {
  if (!(await isAdminServer(req))) {
    return NextResponse.json({ error: "Access denied" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json([]);
  }
  const { data, error } = await supabaseAdmin
    .from("results")
    .select("*")
    .order("taken_at", { ascending: false })
    .limit(200);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const session = await getCurrentUserSession(req);
  if (!session || session.type !== "telegram") {
    return NextResponse.json({ success: true, stored: false, reason: "guest" });
  }
  const body = await req.json().catch(() => null);
  const parsed = ResultSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid result payload" }, { status: 400 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ success: true, stored: false });
  }
  const { error } = await supabaseAdmin.from("results").insert([parsed.data]);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, stored: true });
}
