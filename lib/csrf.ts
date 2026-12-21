import crypto from "crypto";
import { SESSION_COOKIE, sessionCookieOptions } from "./session";

export const CSRF_COOKIE = "csrf_token";
export const CSRF_HEADER = "x-csrf-token";

const ENCODING = "base64url";

export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString(ENCODING);
}

/**
 * Constant-time equality for CSRF tokens.
 */
export function safeEqual(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export type CsrfCookieSet = { name: string; value: string; options: ReturnType<typeof sessionCookieOptions> };

export function issueCsrfCookie(): CsrfCookieSet {
  const token = generateCsrfToken();
  return { name: CSRF_COOKIE, value: token, options: sessionCookieOptions() };
}

/**
 * Verify the double-submit CSRF token: the header/token must match the
 * non-HttpOnly CSRF cookie. Server Actions in Next.js already enforce origin
 * checks, but we add explicit protection for route handlers and any plain
 * form POST that relies on cookie auth.
 */
export function verifyCsrf(
  headerToken: string | null | undefined,
  cookieToken: string | null | undefined
): boolean {
  return safeEqual(headerToken, cookieToken);
}

export { SESSION_COOKIE };