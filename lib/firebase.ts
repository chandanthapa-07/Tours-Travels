import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, initializeAuth, type Auth, type User } from "firebase/auth";
import { initializeFirestore, type Firestore } from "firebase/firestore";

export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

export class FirebaseConfigError extends Error {
  constructor(missing: string[]) {
    super(
      `Missing Firebase configuration: ${missing.join(", ")}. Set these environment variables (NEXT_PUBLIC_FIREBASE_*) before using Firebase.`
    );
    this.name = "FirebaseConfigError";
  }
}

export function assertFirebaseConfig(): Required<typeof firebaseConfig> {
  const missing = Object.entries(firebaseConfig)
    .filter(([, v]) => !v)
    .map(([k]) => k);
  if (missing.length) throw new FirebaseConfigError(missing);
  return firebaseConfig as Required<typeof firebaseConfig>;
}

function createApp(): FirebaseApp {
  assertFirebaseConfig();
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

let app: FirebaseApp | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (!app) app = createApp();
  return app;
}

function makeAuth(): Auth {
  try {
    return initializeAuth(getFirebaseApp());
  } catch {
    return getAuth(getFirebaseApp());
  }
}

let auth: Auth | null = null;

export function getFirebaseAuth(): Auth {
  if (!auth) auth = makeAuth();
  return auth;
}

let firestore: Firestore | null = null;

export function getFirestoreDb(): Firestore {
  if (!firestore) {
    // Long-polling/offline persistence tuned for a web app behind proxies.
    firestore = initializeFirestore(getFirebaseApp(), {
      experimentalForceLongPolling: false,
      ignoreUndefinedProperties: true,
    });
  }
  return firestore;
}

export type FirebaseUser = User;

export function toFirebaseUser(user: User): FirebaseUser {
  return user;
}

/**
 * Client-side authentication helpers (browser/website).
 * These are intentionally separate from server-side token verification
 * (lib/firebase-token.ts) which never trusts client-supplied roles.
 */
export async function signInWithEmailAndPassword(
  email: string,
  password: string
): Promise<{ user: FirebaseUser | null; error: string | null }> {
  try {
    const { signInWithEmailAndPassword: fbSignIn } = await import("firebase/auth");
    const cred = await fbSignIn(getFirebaseAuth(), email, password);
    return { user: cred.user, error: null };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return { user: null, error: message || "Sign in failed" };
  }
}

export async function createUserWithEmailAndPassword(
  email: string,
  password: string,
  displayName?: string
): Promise<{ user: FirebaseUser | null; error: string | null }> {
  try {
    const { createUserWithEmailAndPassword: fbCreate, updateProfile } = await import("firebase/auth");
    const cred = await fbCreate(getFirebaseAuth(), email, password);
    if (displayName) await updateProfile(cred.user, { displayName });
    return { user: cred.user, error: null };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return { user: null, error: message || "Registration failed" };
  }
}

export async function signOut(): Promise<{ success: boolean; error: string | null }> {
  try {
    const { signOut: fbSignOut } = await import("firebase/auth");
    await fbSignOut(getFirebaseAuth());
    return { success: true, error: null };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return { success: false, error: message || "Sign out failed" };
  }
}

export async function sendPasswordResetEmail(email: string): Promise<{ success: boolean; error: string | null }> {
  try {
    const { sendPasswordResetEmail: fbReset } = await import("firebase/auth");
    await fbReset(getFirebaseAuth(), email);
    return { success: true, error: null };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return { success: false, error: message || "Password reset failed" };
  }
}

export async function getIdToken(): Promise<{ token: string | null; error: string | null }> {
  try {
    const u = getFirebaseAuth().currentUser;
    if (!u) return { token: null, error: "No authenticated user" };
    return { token: await u.getIdToken(), error: null };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return { token: null, error: message || "Token error" };
  }
}

export function initializeFirebase(): void {
  getFirebaseApp();
}
