import { supabaseAdmin } from "@/utils/supabase/admin";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";

// GET РІР‚вЂќ statistikalar
export async function GET(req: NextRequest) {
  if (!isAdminAuthenticated(req)) return NextResponse.json({ error: "Ruxsat yo'q" }, { status: 401 });
  const { data, error } = await supabaseAdmin
    .from("results")
    .select("*")
    .order("taken_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

// POST РІР‚вЂќ natija saqlash (anonim)
export async function POST(req: NextRequest) {
  const body: unknown = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Noto'g'ri ma'lumot" }, { status: 400 });
  }
  const result = body as {
    fan?: unknown;
    mavzu?: unknown;
    score?: unknown;
    total?: unknown;
    time_spent?: unknown;
  };
  const { fan, mavzu, score, total, time_spent } = result;
  if (
    typeof fan !== "string" ||
    !fan ||
    typeof mavzu !== "string" ||
    !mavzu ||
    typeof score !== "number" ||
    !Number.isInteger(score) ||
    typeof total !== "number" ||
    !Number.isInteger(total) ||
    total < 1 ||
    score < 0 ||
    score > total ||
    typeof time_spent !== "number" ||
    !Number.isFinite(time_spent) ||
    time_spent < 0
  ) {
    return NextResponse.json({ error: "Noto'g'ri ma'lumot" }, { status: 400 });
  }
  const { error } = await supabaseAdmin
    .from("results")
    .insert([{ fan, mavzu, score, total, time_spent }]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
