import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isDatabaseConfigured } from "@/lib/db";
import { USER_COOKIE_NAME, signUserSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const StatusSchema = z.object({ token: z.string().min(1).max(128) });

export async function GET(req: NextRequest) {
  const token = new URL(req.url).searchParams.get("token") || "";
  const parsed = StatusSchema.safeParse({ token });
  if (!parsed.success) {
    return NextResponse.json({ status: "invalid" }, { status: 400 });
  }

  const ip = getClientIp(req.headers);
  if (!checkRateLimit(`auth-status:${ip}`, 40, 60_000).allowed) {
    return NextResponse.json({ status: "rate_limited" }, { status: 429 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ status: "unavailable" }, { status: 503 });
  }

  const { data, error } = await supabaseAdmin
    .from("login_tokens")
    .select("status, expires_at, telegram_id, language")
    .eq("token", parsed.data.token)
    .single();

  if (error || !data) return NextResponse.json({ status: "invalid" }, { status: 404 });
  if (data.status === "expired" || new Date(data.expires_at).getTime() <= Date.now()) {
    await supabaseAdmin.from("login_tokens").update({ status: "expired" }).eq("token", parsed.data.token);
    return NextResponse.json({ status: "expired" });
  }
  if (data.status !== "confirmed" || !data.telegram_id) {
    return NextResponse.json({ status: "pending" });
  }

  const { data: user } = await supabaseAdmin
    .from("users")
    .select("telegram_id, username, first_name, role, points, language")
    .eq("telegram_id", data.telegram_id)
    .single();

  const adminIds = (process.env.ADMIN_TELEGRAM_IDS || "").split(",").map((id) => id.trim()).filter(Boolean);
  const role = user?.role === "admin" || adminIds.includes(data.telegram_id) ? "admin" : "student";
  const session = {
    type: "telegram" as const,
    telegramId: data.telegram_id,
    username: user?.username || "",
    firstName: user?.first_name || "Student",
    role: role as "admin" | "student",
    points: user?.points || 0,
  };

  const res = NextResponse.json({ status: "confirmed", session });
  res.cookies.set(USER_COOKIE_NAME, signUserSession(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  await supabaseAdmin.from("login_tokens").update({ status: "used" }).eq("token", parsed.data.token);
  return res;
}
