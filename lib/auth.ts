import crypto from "crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import type { UserSession } from "@/types";

export const ADMIN_COOKIE_NAME = "admin_session";
export const USER_COOKIE_NAME = "top_history_user";

function sha256(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

export function safeEqual(a: string, b: string): boolean {
  if (!a || !b) return false;
  return crypto.timingSafeEqual(sha256(a), sha256(b));
}

export function verifyAdminToken(submitted: string): boolean {
  const expected = (process.env.ADMIN_TOKEN ?? "").trim();
  if (!expected || !submitted) return false;
  return safeEqual(submitted.trim(), expected);
}

export async function isAdminServer(req?: NextRequest): Promise<boolean> {
  const userSession = await getCurrentUserSession(req);
  if (userSession?.role === "admin") return true;

  const adminTelegramIds = (process.env.ADMIN_TELEGRAM_IDS || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  if (
    userSession?.type === "telegram" &&
    userSession.telegramId &&
    adminTelegramIds.includes(userSession.telegramId)
  ) {
    return true;
  }

  const expected = (process.env.ADMIN_TOKEN ?? "").trim();
  if (!expected) return false;

  if (req) {
    const cookieVal = req.cookies.get(ADMIN_COOKIE_NAME)?.value ?? "";
    const headerVal = req.headers.get("x-admin-token") ?? "";
    return safeEqual(cookieVal, expected) || safeEqual(headerVal, expected);
  }

  const cookieStore = await cookies();
  const cookieVal = cookieStore.get(ADMIN_COOKIE_NAME)?.value ?? "";
  return safeEqual(cookieVal, expected);
}

function getSigningSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.ADMIN_TOKEN ||
    "dev-fallback-secret-change-in-production"
  );
}

export function signUserSession(session: UserSession): string {
  const payload = Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyUserSession(token: string): UserSession | null {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  if (!safeEqual(sig, expectedSig)) return null;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as UserSession;
  } catch {
    return null;
  }
}

export async function getCurrentUserSession(req?: NextRequest): Promise<UserSession | null> {
  if (req) {
    const raw = req.cookies.get(USER_COOKIE_NAME)?.value ?? "";
    return verifyUserSession(raw);
  }
  const cookieStore = await cookies();
  const raw = cookieStore.get(USER_COOKIE_NAME)?.value ?? "";
  return verifyUserSession(raw);
}
