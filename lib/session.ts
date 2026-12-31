import crypto from "crypto";

export const SESSION_COOKIE = "session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8; // 8 hours

export class SessionError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = "SessionError";
  }
}

export type SessionPayload = {
  uid: string;
  iat: number;
  exp: number;
};

const ENCODING = "base64url";

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new SessionError(
      "SESSION_SECRET is missing or too short (min 32 characters).",
      "missing_secret"
    );
  }
  return secret;
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

/**
 * Reject weak/placeholder secrets in production so a misconfigured deploy
 * fails closed instead of signing sessions with a guessable value.
 */
export function assertSecretUsable(): void {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    if (isProduction()) throw new SessionError("SESSION_SECRET required in production.", "missing_secret");
    return;
  }
  if (secret.length < 32) {
    if (isProduction()) throw new SessionError("SESSION_SECRET must be >= 32 chars in production.", "weak_secret");
    return;
  }
  const placeholders = [/change-me/i, /changeme/i, /secret$/i, /example/i, /your[-_]?secret/i];
  if (placeholders.some((p) => p.test(secret)) && isProduction()) {
    throw new SessionError("SESSION_SECRET looks like a placeholder; use a strong random value.", "weak_secret");
  }
}

function sign(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest(ENCODING);
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export function createSessionToken(userId: string, nowMs: number = Date.now()): string {
  assertSecretUsable();
  const secret = getSecret();
  const payload: SessionPayload = {
    uid: userId,
    iat: Math.floor(nowMs / 1000),
    exp: Math.floor(nowMs / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString(ENCODING);
  const sig = sign(body, secret);
  return `${body}.${sig}`;
}

/**
 * Mint a session token with an explicit expiry (seconds). Used by tests and
 * administrative invalidation; still signed with SESSION_SECRET.
 */
export function createSessionTokenWithExpiry(userId: string, expiresInSeconds: number, nowMs: number = Date.now()): string {
  assertSecretUsable();
  const secret = getSecret();
  const iat = Math.floor(nowMs / 1000);
  const exp = iat + expiresInSeconds;
  const payload: SessionPayload = { uid: userId, iat, exp };
  const body = Buffer.from(JSON.stringify(payload)).toString(ENCODING);
  return `${body}.${sign(body, secret)}`;
}

export type VerifyResult =
  | { ok: true; userId: string; expiresAt: number }
  | { ok: false; reason: string };

export function verifySessionToken(token: string | null | undefined): VerifyResult {
  if (!token) return { ok: false, reason: "missing" };
  const parts = token.split(".");
  if (parts.length !== 2) return { ok: false, reason: "malformed" };
  const [body, sig] = parts;
  if (!body || !sig) return { ok: false, reason: "malformed" };

  let secret: string;
  try {
    secret = getSecret();
  } catch (e) {
    return { ok: false, reason: (e as SessionError).code };
  }

  const expected = sign(body, secret);
  if (!timingSafeEqualStr(sig, expected)) return { ok: false, reason: "bad_signature" };

  let payload: SessionPayload;
  try {
    payload = JSON.parse(Buffer.from(body, ENCODING).toString("utf8")) as SessionPayload;
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (typeof payload?.uid !== "string" || !payload.uid) return { ok: false, reason: "malformed" };
  if (typeof payload.iat !== "number" || typeof payload.exp !== "number")
    return { ok: false, reason: "malformed" };
  if (payload.exp <= payload.iat) return { ok: false, reason: "malformed" };

  const nowSec = Math.floor(Date.now() / 1000);
  if (nowSec >= payload.exp) return { ok: false, reason: "expired" };
  // Reject tokens issued in the future beyond a small clock skew.
  if (payload.iat > nowSec + 60) return { ok: false, reason: "not_yet_valid" };

  return { ok: true, userId: payload.uid, expiresAt: payload.exp };
}

export function sessionCookieOptions(): {
  httpOnly: boolean;
  sameSite: "lax" | "strict" | "none";
  secure: boolean;
  path: string;
  maxAge: number;
} {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction(),
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}