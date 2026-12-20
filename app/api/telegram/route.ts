import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isDatabaseConfigured } from "@/lib/db";
import { safeEqual } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const botApi = (method: string) =>
  `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`;

async function sendMessage(chatId: number, text: string, language: "uz" | "ru" | "en" = "uz", inlineUrl?: string) {
  await fetch(botApi("sendMessage"), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      reply_markup: inlineUrl
        ? { inline_keyboard: [[{ text: language === "ru" ? "Вернуться на сайт" : language === "en" ? "Go back to the site" : "Saytga qaytish", url: inlineUrl }]] }
        : undefined,
    }),
  }).catch(() => undefined);
}

export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-telegram-bot-api-secret-token") || "";
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET || "";
  if (!expected || !safeEqual(secret, expected)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(req.headers);
  if (!checkRateLimit(`telegram:${ip}`, 80, 60_000).allowed) {
    return NextResponse.json({ ok: true });
  }

  const update = await req.json().catch(() => null);
  const message = update?.message;
  if (!message) return NextResponse.json({ ok: true });
  const chatId = Number(message.chat.id);
  const telegramId = String(message.from?.id || "");
  const text = String(message.text || "").trim();
  const firstName = String(message.from?.first_name || "Student");
  const username = String(message.from?.username || "");

  if (!telegramId || !isDatabaseConfigured()) {
    return NextResponse.json({ ok: true });
  }

  if (text.startsWith("/language")) {
    await sendMessage(chatId, "Choose: /language uz, /language ru, /language en");
    const language = text.split(/\s+/)[1]?.trim();
    if (["uz", "ru", "en"].includes(language)) {
      await supabaseAdmin.from("users").upsert({
        telegram_id: telegramId, first_name: firstName, username, language,
      }, { onConflict: "telegram_id" });
      await sendMessage(chatId, language === "ru" ? "Язык обновлён." : language === "en" ? "Language updated." : "Til o'zgartirildi.", language as "uz" | "ru" | "en");
    }
    return NextResponse.json({ ok: true });
  }

  if (text === "/help") {
    await sendMessage(chatId, "Commands: /start, /me, /help, /delete, /notifications, /language uz|ru|en");
    return NextResponse.json({ ok: true });
  }

  if (text === "/notifications") {
    const language = "uz";
    await sendMessage(chatId, "Optional quiz result messages are currently disabled.", language);
    return NextResponse.json({ ok: true });
  }

  if (text === "/delete") {
    const { data: user } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("telegram_id", telegramId)
      .maybeSingle();
    if (user?.id) {
      await supabaseAdmin.from("results").delete().eq("user_id", user.id);
    }
    await supabaseAdmin.from("users").delete().eq("telegram_id", telegramId);
    await sendMessage(chatId, "Your account data and quiz results were deleted.", "uz");
    return NextResponse.json({ ok: true });
  }

  if (text === "/me") {
    const { data: user } = await supabaseAdmin.from("users").select("points, role, language").eq("telegram_id", telegramId).single();
    const language = (user?.language || "uz") as "uz" | "ru" | "en";
    const messageText = language === "ru"
      ? `Баллы: ${user?.points || 0}\nРоль: ${user?.role || "student"}`
      : language === "en"
        ? `Points: ${user?.points || 0}\nRole: ${user?.role || "student"}`
        : `Ball: ${user?.points || 0}\nRol: ${user?.role || "student"}`;
    await sendMessage(chatId, messageText, language);
    return NextResponse.json({ ok: true });
  }

  if (text.startsWith("/start")) {
    const token = text.split(/\s+/)[1]?.trim();
    if (!token) {
      await sendMessage(chatId, "Open the Top History website and press Continue.");
      return NextResponse.json({ ok: true });
    }
    const { data: login } = await supabaseAdmin
      .from("login_tokens")
      .select("status, expires_at, language")
      .eq("token", token)
      .single();
    if (!login || login.status !== "pending" || new Date(login.expires_at).getTime() <= Date.now()) {
      await sendMessage(chatId, "This login link is invalid or expired.", "uz");
      return NextResponse.json({ ok: true });
    }
    const language = login.language as "uz" | "ru" | "en";
    const adminIds = (process.env.ADMIN_TELEGRAM_IDS || "").split(",").map((id) => id.trim()).filter(Boolean);
    const role = adminIds.includes(telegramId) ? "admin" : "student";
    await supabaseAdmin.from("users").upsert({
      telegram_id: telegramId,
      username,
      first_name: firstName,
      language,
      role,
    }, { onConflict: "telegram_id" });
    await supabaseAdmin.from("login_tokens").update({
      status: "confirmed",
      telegram_id: telegramId,
      confirmed_at: new Date().toISOString(),
    }).eq("token", token);

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://visola-psi.vercel.app";
    const textDone = language === "ru"
      ? "Готово! Вернитесь на сайт."
      : language === "en"
        ? "Done! Go back to the site."
        : "Tayyor! Saytga qayting.";
    await sendMessage(chatId, textDone, language, siteUrl);
  }

  return NextResponse.json({ ok: true });
}
