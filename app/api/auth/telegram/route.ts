import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  USER_COOKIE_NAME,
  getCurrentUserSession,
  signUserSession,
} from "@/lib/auth";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isDatabaseConfigured } from "@/lib/db";
import crypto from "crypto";
import type { Lang } from "@/types";

const AuthBodySchema = z.object({
  mode: z.enum(["guest", "telegram"]),
  language: z.enum(["uz", "ru", "en"]).optional(),
  token: z.string().min(1).max(128).optional(),
});

export async function GET(req: NextRequest) {
  if (process.env.AUTH_ENABLED !== "true") {
    return NextResponse.json({ session: null, authEnabled: false });
  }
  const session = await getCurrentUserSession(req);
  return NextResponse.json({ session });
}

export async function POST(req: NextRequest) {
  if (process.env.AUTH_ENABLED !== "true") {
    return NextResponse.json({ error: "Authentication is disabled" }, { status: 404 });
  }
  const body = await req.json().catch(() => null);
  const parsed = AuthBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid auth request" }, { status: 400 });
  }

  const session =
    parsed.data.mode === "guest"
      ? { type: "guest" as const }
      : null;

  if (session) {
    const res = NextResponse.json({ success: true, session });
    res.cookies.set(USER_COOKIE_NAME, signUserSession(session), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Telegram login database is not configured" }, { status: 503 });
  }

  const token = crypto.randomBytes(32).toString("base64url");
  const language = (parsed.data.language || "uz") as Lang;
  const { error } = await supabaseAdmin.from("login_tokens").insert({
    token,
    language,
    status: "pending",
    expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
  });
  if (error) {
    return NextResponse.json({ error: "Could not create login token" }, { status: 500 });
  }

  const botUsername = process.env.TELEGRAM_BOT_USERNAME || process.env.NEXT_PUBLIC_BOT_USERNAME || "";
  return NextResponse.json({
    success: true,
    token,
    url: botUsername ? `https://t.me/${botUsername}?start=${token}` : null,
  });
}

export async function DELETE(req: NextRequest) {
  const session = await getCurrentUserSession(req);
  if (process.env.AUTH_ENABLED === "true" && session?.type === "telegram" && session.telegramId) {
    const { data: user } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("telegram_id", session.telegramId)
      .maybeSingle();
    if (user?.id) {
      await supabaseAdmin.from("results").delete().eq("user_id", user.id);
    }
    await supabaseAdmin.from("users").delete().eq("telegram_id", session.telegramId);
  }
  const res = NextResponse.json({ success: true });
  res.cookies.set(USER_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
