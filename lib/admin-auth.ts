import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export const ADMIN_SESSION_COOKIE = "top_history_admin_session";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function constantTimeEqual(left: string, right: string): boolean {
  const leftHash = createHash("sha256").update(left).digest();
  const rightHash = createHash("sha256").update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}

function getClientKey(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export function consumeAdminLoginAttempt(request: NextRequest): number {
  const now = Date.now();
  for (const [key, attempt] of loginAttempts) {
    if (attempt.resetAt <= now) loginAttempts.delete(key);
  }

  const key = getClientKey(request);
  let attempt = loginAttempts.get(key);
  if (!attempt || attempt.resetAt <= now) {
    attempt = { count: 0, resetAt: now + LOGIN_WINDOW_MS };
  }
  if (attempt.count >= MAX_LOGIN_ATTEMPTS) {
    loginAttempts.set(key, attempt);
    return Math.ceil((attempt.resetAt - now) / 1000);
  }

  attempt.count += 1;
  loginAttempts.set(key, attempt);
  return 0;
}

export function clearAdminLoginAttempts(request: NextRequest): void {
  loginAttempts.delete(getClientKey(request));
}

export function verifyAdminToken(submitted: string): boolean {
  const expected = process.env.ADMIN_TOKEN;
  return Boolean(expected && constantTimeEqual(submitted, expected));
}

export function createAdminSessionValue(): string | null {
  const token = process.env.ADMIN_TOKEN;
  if (!token) return null;
  return createHmac("sha256", token)
    .update("top-history-admin-session-v1")
    .digest("base64url");
}

export function isAdminAuthenticated(request: NextRequest): boolean {
  const expected = createAdminSessionValue();
  const submitted = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  return Boolean(expected && submitted && constantTimeEqual(submitted, expected));
}
