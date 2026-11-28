import { NextRequest, NextResponse } from "next/server";

// Simple in-memory rate limiter (per IP, resets on cold start)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);
  if (!record || now > record.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  record.count++;
  if (record.count > MAX_ATTEMPTS) return true;
  return false;
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);

  if (isRateLimited(ip)) {
    return NextResponse.json(
      {
        error:
          "Juda ko'p urinish. 15 daqiqadan so'ng qayta urinib ko'ring. / Слишком много попыток. Повторите через 15 минут.",
      },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const submitted = typeof body?.token === "string" ? body.token.trim() : "";
  const expected = (process.env.ADMIN_TOKEN ?? "").trim();

  if (!expected) {
    return NextResponse.json(
      {
        error:
          "Server konfiguratsiyasida ADMIN_TOKEN yo'q. Vercel'da Environment Variables ga qo'shing. / ADMIN_TOKEN не задан в настройках сервера.",
      },
      { status: 500 }
    );
  }

  if (!submitted || submitted !== expected) {
    return NextResponse.json(
      {
        error:
          "Token noto'g'ri. Qaytadan urinib ko'ring. / Неверный токен. Попробуйте снова.",
      },
      { status: 401 }
    );
  }

  // Success — clear rate limit for this IP
  rateLimitMap.delete(ip);

  const response = NextResponse.json({ success: true });
  response.cookies.set("admin_session", submitted, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8, // 8 hours
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set("admin_session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
