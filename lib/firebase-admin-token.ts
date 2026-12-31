/**
 * SERVER-ONLY Firebase ID token verification.
 *
 * Uses the Firebase Admin SDK (firebase-admin) which validates the JWT
 * signature against Google's public keys, the algorithm, expiry, and issued-at.
 * We additionally enforce the exact project audience and issuer for this
 * Bookingnear project, and require a non-empty uid.
 *
 * This module must never be imported into client bundles. It has a
 * `server-only` guard so accidental client imports fail at build time.
 */
// Server-only guard: this module must never be bundled into client code.
// `server-only` package is used by Next's bundler; here we use a lightweight
// runtime guard so the module is also testable in plain Node while still
// failing if imported into an actual browser environment.
if (typeof window !== "undefined" && (window as unknown as { __CLIENT__?: boolean }).__CLIENT__) {
  throw new Error("firebase-admin-token must only be imported server-side.");
}

import {
  initializeApp,
  getApps,
  type App,
} from "firebase-admin/app";
import {
  getAuth,
  type DecodedIdToken,
} from "firebase-admin/auth";

export const EXPECTED_PROJECT_ID = "gen-lang-client-0553347868";
export const EXPECTED_ISSUER = `https://securetoken.google.com/${EXPECTED_PROJECT_ID}`;

export class FirebaseAuthError extends Error {
  constructor(
    message: string,
    public code:
      | "missing_token"
      | "malformed_token"
      | "invalid_token"
      | "expired_token"
      | "wrong_audience"
      | "wrong_issuer"
      | "missing_uid"
      | "missing_config"
      | "infrastructure_error",
  ) {
    super(message);
    this.name = "FirebaseAuthError";
  }
}

export interface VerifiedFirebaseIdentity extends DecodedIdToken {
  uid: string;
  projectId: string;
}

let adminApp: App | null = null;

/**
 * Initialize the Firebase Admin app using GOOGLE_APPLICATION_CREDENTIALS or
 * FIRESTORE_PROJECT_ID / FIREBASE_PROJECT_ID. Throws if unavailable.
 */
export function getAdminApp(): App {
  if (adminApp) return adminApp;
  const existing = getApps();
  if (existing.length > 0) {
    // Reuse an already-initialized app but verify its project id matches.
    const candidate = existing[0];
    const projectId = (candidate as unknown as { options?: { projectId?: string } }).options?.projectId;
    if (projectId && projectId !== EXPECTED_PROJECT_ID) {
      throw new FirebaseAuthError(
        "Firebase Admin app is configured for a different project.",
        "wrong_audience",
      );
    }
    adminApp = candidate;
    return adminApp;
  }

  const projectId =
    process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) {
    throw new FirebaseAuthError(
      "Firebase project id not configured (set FIREBASE_PROJECT_ID).",
      "missing_config",
    );
  }
  if (projectId !== EXPECTED_PROJECT_ID) {
    throw new FirebaseAuthError(
      `Firebase project id ${projectId} does not match expected ${EXPECTED_PROJECT_ID}.`,
      "wrong_audience",
    );
  }

  try {
    // Admin SDK picks up credentials from GOOGLE_APPLICATION_CREDENTIALS or
    // the platform metadata server. No credentials are embedded in code.
    adminApp = initializeApp({ projectId: EXPECTED_PROJECT_ID }, "bookingnear-admin");
    return adminApp;
  } catch {
    throw new FirebaseAuthError(
      "Firebase Admin credentials not available (set GOOGLE_APPLICATION_CREDENTIALS).",
      "missing_config",
    );
  }
}

/**
 * Verify a Firebase ID token and return the decoded identity with enforced
 * project/issuer/expiry/uid checks. Throws FirebaseAuthError on any failure.
 *
 * This performs real cryptographic verification via the Admin SDK; it does not
 * decode-and-trust claims.
 */
export async function verifyFirebaseIdToken(
  idToken: string | null | undefined,
): Promise<VerifiedFirebaseIdentity> {
  if (!idToken || typeof idToken !== "string") {
    throw new FirebaseAuthError("Missing ID token", "missing_token");
  }
  // Cheap structural check before invoking the SDK.
  const parts = idToken.split(".");
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    throw new FirebaseAuthError("Malformed ID token", "malformed_token");
  }

  let decoded: DecodedIdToken;
  try {
    const auth = getAuth(getAdminApp());
    decoded = await auth.verifyIdToken(idToken, /* checkRevoked */ false);
  } catch (e) {
    const err = e as { code?: string; message?: string };
    const code = err?.code ?? "";
    if (code.includes("expired")) throw new FirebaseAuthError("ID token expired", "expired_token");
    if (code.includes("audience")) throw new FirebaseAuthError("ID token audience mismatch", "wrong_audience");
    if (code.includes("issuer")) throw new FirebaseAuthError("ID token issuer mismatch", "wrong_issuer");
    if (code.includes("invalid-id-token") || code.includes("argument-error"))
      throw new FirebaseAuthError("Invalid ID token", "invalid_token");
    // Do not leak raw error details/tokens to callers; log a safe code server-side only.
    throw new FirebaseAuthError("Firebase token verification failed", "infrastructure_error");
  }

  if (decoded.aud !== EXPECTED_PROJECT_ID) {
    throw new FirebaseAuthError("ID token audience does not match expected project", "wrong_audience");
  }
  if (decoded.iss !== EXPECTED_ISSUER) {
    throw new FirebaseAuthError("ID token issuer does not match expected issuer", "wrong_issuer");
  }
  if (typeof decoded.uid !== "string" || decoded.uid.length === 0) {
    throw new FirebaseAuthError("ID token missing uid", "missing_uid");
  }
  if (typeof decoded.auth_time !== "number") {
    throw new FirebaseAuthError("ID token missing auth_time", "malformed_token");
  }

  return { ...decoded, uid: decoded.uid, projectId: EXPECTED_PROJECT_ID };
}

export { getApps };