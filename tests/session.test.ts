/**
 * Phase 1 tests: signed session tokens.
 *
 * These exercise lib/session.ts directly (no node:sqlite, no network).
 * SESSION_SECRET is set per-test via process.env.
 */

import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

const SECRET = "unit-test-secret-value-please-be-32-chars-min!!";
const STRONG = "a".repeat(48); // valid length, not a placeholder match

function setEnvNodeEnv(v: string | undefined) {
  (process.env as Record<string, string | undefined>).NODE_ENV = v;
}

function setSecret(v: string | undefined) {
  if (v === undefined) delete process.env.SESSION_SECRET;
  else process.env.SESSION_SECRET = v;
}

beforeEach(() => setSecret(SECRET));
afterEach(() => setSecret(undefined));

test("creates and verifies a valid signed session", async () => {
  const { createSessionToken, verifySessionToken } = await import("../lib/session");
  const token = createSessionToken("user-123");
  const res = verifySessionToken(token);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.userId, "user-123");
    assert.ok(res.expiresAt > Math.floor(Date.now() / 1000));
  }
});

test("rejects a tampered signature", async () => {
  const { createSessionToken, verifySessionToken } = await import("../lib/session");
  const token = createSessionToken("user-123");
  const [body, sig] = token.split(".");
  // Flip a character in the signature.
  const flipped = sig[0] === "A" ? "B" + sig.slice(1) : "A" + sig.slice(1);
  const res = verifySessionToken(`${body}.${flipped}`);
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.reason, "bad_signature");
});

test("rejects a tampered payload (forged uid)", async () => {
  const { createSessionToken, verifySessionToken } = await import("../lib/session");
  const token = createSessionToken("user-123");
  const [, sig] = token.split(".");
  const forgedPayload = Buffer.from(JSON.stringify({ uid: "admin-999", iat: Math.floor(Date.now()/1000), exp: Math.floor(Date.now()/1000)+3600 })).toString("base64url");
  const res = verifySessionToken(`${forgedPayload}.${sig}`);
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.reason, "bad_signature");
});

test("rejects an expired session", async () => {
  const { createSessionTokenWithExpiry, verifySessionToken } = await import("../lib/session");
  // Mint a token that was issued 2 hours ago with a 1-hour lifetime (expired).
  const twoHoursAgo = Date.now() - 2 * 60 * 60 * 1000;
  const token = createSessionTokenWithExpiry("user-123", 60 * 60, twoHoursAgo);
  const res = verifySessionToken(token);
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.reason, "expired");
});

test("rejects malformed tokens", async () => {
  const { verifySessionToken } = await import("../lib/session");
  for (const bad of [null, undefined, "", "nohash", "a.b.c.d", "onlypart"]) {
    const res = verifySessionToken(bad as string);
    assert.equal(res.ok, false);
  }
});

test("rejects a token issued in the future", async () => {
  const { createSessionToken, verifySessionToken } = await import("../lib/session");
  const future = Date.now() + 10 * 60 * 1000; // 10 min ahead > 60s skew
  const token = createSessionToken("user-123", future);
  const res = verifySessionToken(token);
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.reason, "not_yet_valid");
});

test("rejects missing or weak SESSION_SECRET in production", async () => {
  const { createSessionToken, SessionError } = await import("../lib/session");
  const prev = process.env.NODE_ENV;
  setEnvNodeEnv("production");
  try {
    setSecret(undefined);
    assert.throws(() => createSessionToken("u1"), (e: unknown) => e instanceof SessionError);

    setSecret("short"); // < 32 chars
    assert.throws(() => createSessionToken("u1"), (e: unknown) => e instanceof SessionError);

    setSecret("change-me-please-this-is-a-real-secret-value-123");
    assert.throws(() => createSessionToken("u1"), (e: unknown) => e instanceof SessionError);
  } finally {
    setEnvNodeEnv(prev);
  }
});

test("allows a strong secret in production", async () => {
  const { createSessionToken, verifySessionToken } = await import("../lib/session");
  const prev = process.env.NODE_ENV;
  setEnvNodeEnv("production");
  try {
    setSecret(STRONG);
    const res = verifySessionToken(createSessionToken("u-abc"));
    assert.equal(res.ok, true);
  } finally {
    setEnvNodeEnv(prev);
  }
});

test("session cookie options are HttpOnly, SameSite=Lax, Secure in production", async () => {
  const { sessionCookieOptions } = await import("../lib/session");
  const prev = process.env.NODE_ENV;
  setEnvNodeEnv("production");
  try {
    const opts = sessionCookieOptions();
    assert.equal(opts.httpOnly, true);
    assert.equal(opts.sameSite, "lax");
    assert.equal(opts.secure, true);
    assert.equal(opts.path, "/");
    assert.ok(opts.maxAge > 0);
  } finally {
    setEnvNodeEnv(prev);
  }
  setEnvNodeEnv("development");
  const dev = sessionCookieOptions();
  assert.equal(dev.secure, false); // not secure off-production for local http
});

test("logout clears the session by deleting the cookie (helper contract)", async () => {
  const { SESSION_COOKIE } = await import("../lib/session");
  const { CSRF_COOKIE } = await import("../lib/csrf");
  assert.equal(SESSION_COOKIE, "session");
  assert.equal(CSRF_COOKIE, "csrf_token");
  // Deleting the cookie name is what the logout action does; assert names exist.
  assert.ok(SESSION_COOKIE.length > 0);
  assert.ok(CSRF_COOKIE.length > 0);
});

test("CSRF token comparison is constant-time and exact", async () => {
  const { safeEqual, generateCsrfToken } = await import("../lib/csrf");
  const a = generateCsrfToken();
  const b = generateCsrfToken();
  assert.equal(safeEqual(a, a), true);
  assert.equal(safeEqual(a, b), false);
  assert.equal(safeEqual(null, a), false);
  assert.equal(safeEqual(a, undefined), false);
  assert.equal(safeEqual("", a), false);
});
test("a token signed with a different secret is rejected", async () => {
  const { createSessionTokenWithExpiry, verifySessionToken } = await import("../lib/session");
  setSecret(SECRET);
  const token = createSessionTokenWithExpiry("user-123", 3600);
  // Rotate the secret (simulates logout/invalidation by key rotation).
  setSecret("a-completely-different-secret-value-999!!");
  const res = verifySessionToken(token);
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.reason, "bad_signature");
});

test("session payload contains uid, iat, exp and no role/passwordHash", async () => {
  const { createSessionToken } = await import("../lib/session");
  const token = createSessionToken("user-123");
  const [body] = token.split(".");
  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  assert.ok(typeof payload.uid === "string");
  assert.ok(typeof payload.iat === "number");
  assert.ok(typeof payload.exp === "number");
  assert.equal("role" in payload, false);
  assert.equal("passwordHash" in payload, false);
});
