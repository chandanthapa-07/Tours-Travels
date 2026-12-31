import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword as fbSignIn,
  createUserWithEmailAndPassword as fbCreate,
  signOut as fbSignOut,
  sendPasswordResetEmail as fbSendReset,
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";

const config = {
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
    super(`Missing Firebase configuration: ${missing.join(", ")}`);
    this.name = "FirebaseConfigError";
  }
}

export function assertFirebaseConfig(): Required<typeof config> {
  const missing = Object.entries(config).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) throw new FirebaseConfigError(missing);
  return config as Required<typeof config>;
}

function app(): FirebaseApp {
  assertFirebaseConfig();
  return getApps().length ? getApps()[0] : initializeApp(config);
}

let authInstance: ReturnType<typeof getAuth> | null = null;

export function getFirebaseAuth() {
  if (!authInstance) authInstance = getAuth(app());
  return authInstance;
}

let dbInstance: ReturnType<typeof getFirestore> | null = null;

export function getFirebaseDb() {
  if (!dbInstance) dbInstance = getFirestore(app());
  return dbInstance;
}

export function toUser(u: User) {
  return {
    uid: u.uid,
    email: u.email,
    displayName: u.displayName,
    photoURL: u.photoURL,
    phoneNumber: u.phoneNumber,
  };
}

export async function signIn(email: string, password: string) {
  const cred = await fbSignIn(getFirebaseAuth(), email, password);
  return { user: toUser(cred.user), error: null as string | null };
}

export async function register(email: string, password: string, displayName?: string) {
  const cred = await fbCreate(getFirebaseAuth(), email, password);
  if (displayName) {
    const { updateProfile } = await import("firebase/auth");
    await updateProfile(cred.user, { displayName });
  }
  return { user: toUser(cred.user), error: null as string | null };
}

export async function logout() {
  await fbSignOut(getFirebaseAuth());
  return { success: true, error: null as string | null };
}

export async function sendReset(email: string) {
  await fbSendReset(getFirebaseAuth(), email);
  return { success: true, error: null as string | null };
}

export async function getIdToken(): Promise<string | null> {
  const u = getFirebaseAuth().currentUser;
  if (!u) return null;
  return u.getIdToken();
}

export async function onAuthChange(cb: (user: User | null) => void) {
  return onAuthStateChanged(getFirebaseAuth(), cb);
}

const USERS = "users";

export async function ensureUserProfile(user: User, role: string = "CUSTOMER"): Promise<void> {
  const ref = doc(getFirebaseDb(), USERS, user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return;
  await setDoc(
    ref,
    {
      uid: user.uid,
      email: user.email ?? null,
      name: user.displayName ?? user.email?.split("@")[0] ?? "User",
      role,
      status: "ACTIVE",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function getUserProfile(uid: string) {
  const snap = await getDoc(doc(getFirebaseDb(), USERS, uid));
  return snap.exists() ? snap.data() : null;
}