import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  USER_COOKIE_NAME,
  getCurrentUserSession,
  signUserSession,
} from "@/lib/auth";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isDatabaseConfigured } from "@/lib/db";

const AuthBodySchema = z.object({
  mode: z.enum(["guest", "telegram"]),
  telegramId: z.string().optional(),
  username: z.string().optional(),
  firstName: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const session = await getCurrentUserSession(req);
  return NextResponse.json({ session });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = AuthBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid auth request" }, { status: 400 });
  }

  const session =
    parsed.data.mode === "guest"
      ? { type: "guest" as const }
      : {
          type: "telegram" as const,
          telegramId: parsed.data.telegramId || "",
          username: parsed.data.username || "",
          firstName: parsed.data.firstName || "Student",
          role: "student" as const,
          points: 0,
        };

  if (session.type === "telegram" && session.telegramId && isDatabaseConfigured()) {
    try {
      await supabaseAdmin.from("users").upsert(
        {
          telegram_id: session.telegramId,
          username: session.username,
          first_name: session.firstName,
        },
        { onConflict: "telegram_id" }
      );
    } catch {}
  }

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

export async function DELETE() {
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
