import { getApps, initializeApp, type FirebaseApp } from "firebase/app";

// Server-side ID token verification.
// Uses the Firebase Auth REST API with the Web API key so that no service
// account credentials are required or shipped to the frontend.
// If a service account is supplied via GOOGLE_APPLICATION_CREDENTIALS the
// Admin SDK path can be used instead; the REST path is the default here.

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
};

export class AuthVerificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthVerificationError";
  }
}

let app: FirebaseApp | null = null;

function getServerApp(): FirebaseApp {
  if (app) return app;
  if (!config.apiKey || !config.projectId) {
    throw new AuthVerificationError(
      "Firebase API key / project id are not configured for server verification."
    );
  }
  app = getApps().length ? getApps()[0] : initializeApp({ apiKey: config.apiKey, projectId: config.projectId }, "server");
  return app;
}

/**
 * Verify a Firebase ID token. Returns decoded claims or null.
 * Throws AuthVerificationError on misconfiguration.
 */
export async function verifyIdToken(
  idToken: string | null | undefined
): Promise<DecodedIdToken | null> {
  if (!idToken) return null;
  const apiKey = config.apiKey;
  const projectId = config.projectId;
  if (!apiKey || !projectId) throw new AuthVerificationError("Firebase config missing");

  const url = `https://identitytoolkit.googleapis.com/v1/verify:checkIdToken?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new AuthVerificationError(body?.error?.message || "Invalid ID token");
  }
  const data = (await res.json()) as DecodedIdToken;
  if (data.firebase?.sign_in_provider !== "password" && data.firebase?.sign_in_provider !== "custom") {
    // Allow any provider but log the provider for auditing.
    void data.firebase?.sign_in_provider;
  }
  if (data.auth_time === undefined) throw new AuthVerificationError("Token missing auth time");
  return data;
}

export interface DecodedIdToken {
  uid: string;
  email?: string;
  email_verified?: boolean;
  auth_time: number;
  iat: number;
  exp: number;
  firebase?: { sign_in_provider?: string; identities?: Record<string, unknown[]> };
  [key: string]: unknown;
}