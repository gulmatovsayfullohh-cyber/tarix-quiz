import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  clearAdminLoginAttempts,
  consumeAdminLoginAttempt,
  createAdminSessionValue,
  isAdminAuthenticated,
  verifyAdminToken,
} from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  const body: unknown = await req.json().catch(() => null);
  const payload = body && typeof body === "object" ? body as { token?: unknown; lang?: unknown } : {};
  const isRussian = payload.lang === "ru";
  const message = (uz: string, ru: string) => isRussian ? ru : uz;

  if (!process.env.ADMIN_TOKEN) {
    return NextResponse.json(
      { error: message("Serverda ADMIN_TOKEN sozlanmagan.", "Р СњР В° РЎРѓР ВµРЎР‚Р Р†Р ВµРЎР‚Р Вµ Р Р…Р Вµ Р Р…Р В°РЎРѓРЎвЂљРЎР‚Р С•Р ВµР Р… ADMIN_TOKEN.") },
      { status: 503 },
    );
  }

  const retryAfter = consumeAdminLoginAttempt(req);
  if (retryAfter > 0) {
    return NextResponse.json(
      { error: message("Urinishlar soni oshib ketdi. Birozdan keyin qayta urinib ko'ring.", "Р РЋР В»Р С‘РЎв‚¬Р С”Р С•Р С Р СР Р…Р С•Р С–Р С• Р С—Р С•Р С—РЎвЂ№РЎвЂљР С•Р С”. Р СџР С•Р С—РЎР‚Р С•Р В±РЎС“Р в„–РЎвЂљР Вµ Р С—Р С•Р В·Р В¶Р Вµ.") },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }

  const submitted = typeof payload.token === "string" ? payload.token : "";
  if (!verifyAdminToken(submitted)) {
    return NextResponse.json(
      { error: message("Token noto'g'ri. Qaytadan urinib ko'ring.", "Р СњР ВµР Р†Р ВµРЎР‚Р Р…РЎвЂ№Р в„– РЎвЂљР С•Р С”Р ВµР Р…. Р СџР С•Р С—РЎР‚Р С•Р В±РЎС“Р в„–РЎвЂљР Вµ Р ВµРЎвЂ°РЎвЂ РЎР‚Р В°Р В·.") },
      { status: 401 },
    );
  }

  clearAdminLoginAttempts(req);
  const session = createAdminSessionValue();
  if (!session) {
    return NextResponse.json(
      { error: message("Serverda ADMIN_TOKEN sozlanmagan.", "Р СњР В° РЎРѓР ВµРЎР‚Р Р†Р ВµРЎР‚Р Вµ Р Р…Р Вµ Р Р…Р В°РЎРѓРЎвЂљРЎР‚Р С•Р ВµР Р… ADMIN_TOKEN.") },
      { status: 503 },
    );
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  return response;
}

export async function GET(req: NextRequest) {
  return NextResponse.json({ authenticated: isAdminAuthenticated(req) });
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
