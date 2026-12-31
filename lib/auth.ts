import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import crypto from "crypto";
import { getDb, nowSec } from "./db";
import { initializeFirebase } from "./firebase";
import {
  createSessionToken as createSignedSessionToken,
  verifySessionToken,
  sessionCookieOptions,
  SessionError,
  SESSION_MAX_AGE_SECONDS,
  SESSION_COOKIE,
} from "./session";
import { CSRF_COOKIE, CSRF_HEADER, issueCsrfCookie } from "./csrf";

export type Role = "SUPER_ADMIN" | "ADMIN" | "STAFF" | "TRAVEL_AGENT" | "CUSTOMER";

export type User = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  status: string;
  phone: string | null;
  address: string | null;
  avatar: string | null;
  createdAt: number;
  updatedAt: number;
};

export type SafeUser = Omit<User, "passwordHash">;

function hashPassword(password: string, salt: string) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

export function toSafeUser(u: User): SafeUser {
  const { passwordHash, ...rest } = u;
  void passwordHash;
  return rest;
}

/**
 * Initialize Firebase app
 * Call once at startup
 */
export function initFirebase() {
  initializeFirebase();
}

/**
 * Types for Firebase User
 */
export interface FirebaseUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  phoneNumber: string | null;
  metadata: {
    creationTime?: string;
    lastSignInTime?: string;
  };
  refreshToken: string | null;
}

/**
 * Firebase Authentication status
 */
export type AuthStatus = "signed-in" | "signed-out" | "pending";

/**
 * Firebase Authentication state
 */
export interface AuthState {
  status: AuthStatus;
  user: FirebaseUser | null;
  loading: boolean;
}

export async function registerUser(
  name: string,
  email: string,
  password: string,
  role: Role = "CUSTOMER"
): Promise<User> {
  const db = getDb();
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) throw new Error("Email already registered");
  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = `${salt}:${hashPassword(password, salt)}`;
  const now = nowSec();
  const user: User = {
    id: crypto.randomUUID(),
    name,
    email,
    passwordHash,
    role,
    status: "ACTIVE",
    phone: null,
    address: null,
    avatar: null,
    createdAt: now,
    updatedAt: now,
  };
  db.prepare(
    `INSERT INTO users (id,name,email,passwordHash,role,status,phone,address,avatar,createdAt,updatedAt)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`
  ).run(
    user.id,
    user.name,
    user.email,
    user.passwordHash,
    user.role,
    user.status,
    user.phone,
    user.address,
    user.avatar,
    user.createdAt,
    user.updatedAt
  );
  db.prepare(
    "INSERT INTO notifications (userId,title,message,type,read,createdAt) VALUES (?,?,?,?,?,?)"
  ).run(user.id, "Welcome to Bookingnear", "Your account is ready. Start exploring destinations and packages.", "WELCOME", 0, now);
  return user;
}

function verifyUserSQLite(email: string, password: string): User | null {
  const row = getDb().prepare("SELECT * FROM users WHERE email = ?").get(email) as User | undefined;
  if (!row) return null;
  if (row.status !== "ACTIVE") return null;
  const [salt, hash] = row.passwordHash.split(":");
  const computed = hashPassword(password, salt);
  if (hash.length !== computed.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(computed, "hex"))) return null;
  return row;
}

export async function verifyUser(email: string, password: string): Promise<User | null> {
  // SQLite remains the authoritative identity store for the website.
  // Firebase Authentication is the shared identity provider used by the
  // website and the Android app; a Firebase-only account is NOT promoted to
  // an admin here and cannot be used until a Firebase UID mapping and a
  // non-default role are recorded (see lib/firebase-sync.ts).
  return verifyUserSQLite(email, password);
}

export async function getUserById(id: string): Promise<User | null> {
  const row = getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) as User | undefined;
  return row ?? null;
}

export async function getSessionUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const result = verifySessionToken(token);
  if (!result.ok) return null;

  // Resolve the user and the CURRENT role from SQLite. The cookie carries no
  // trusted role data, so role changes/disabled accounts take effect immediately.
  const user = await getUserById(result.userId);
  if (!user || user.status !== "ACTIVE") return null;
  return user;
}

/**
 * Create a signed, expiring session cookie value. The role is intentionally
 * NOT included: authorization always re-reads the role from SQLite.
 */
export function createSessionToken(user: User): string {
  return createSignedSessionToken(user.id);
}

/**
 * Get user role for authorization
 */
export function getUserRole(user: User | null): Role {
  if (!user) return "CUSTOMER";
  return user.role;
}

/**
 * Check if user is authenticated
 */
export async function isAuthenticated(): Promise<boolean> {
  const user = await getSessionUser();
  return user !== null;
}

/**
 * Check if user is admin (SUPER_ADMIN or ADMIN)
 */
export function isAdmin(user: User | null): boolean {
  if (!user) return false;
  return user.role === "SUPER_ADMIN" || user.role === "ADMIN";
}

/**
 * Check if user is SUPER_ADMIN only
 */
export function isSuperAdmin(user: User | null): boolean {
  if (!user) return false;
  return user.role === "SUPER_ADMIN";
}

/**
 * Check if user can access booking
 */
export function canAccessBooking(
  user: User | null,
  bookingCustomerId: string
): boolean {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN") return true;
  if (user.role === "ADMIN") return true; // Owner can access all bookings
  if (user.role === "CUSTOMER") return bookingCustomerId === user.id;
  if (user.role === "TRAVEL_AGENT") return bookingCustomerId === user.id;
  if (user.role === "STAFF") return false;
  return false;
}

/**
 * Check if user can manage content
 */
export function canManageContent(user: User | null): boolean {
  if (!user) return false;
  return user.role === "SUPER_ADMIN" || user.role === "ADMIN";
}

/**
 * Get display name for user
 */
export function getDisplayName(user: User | null): string {
  if (!user) return "Guest";
  return user.name || user.email || "Guest";
}

/**
 * Get user photo URL
 */
export function getPhotoURL(user: User | null): string | null {
  if (!user) return null;
  return user.avatar || null;
}

/**
 * Sign in action for website login
 * Website authentication uses SQLite as the authoritative identity store.
 */
export async function loginAction(formData: FormData) {
  "use server";

  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "").trim();

  if (!email || !password) {
    redirect("/login?error=1");
  }

  // SQLite is the authoritative website identity store.
  const user = await verifyUser(email, password);

  if (!user) {
    redirect("/login?error=1");
  }

  const cookieStore = await cookies();
  cookieStore.set("session", createSessionToken(user), sessionCookieOptions());
  const csrf = issueCsrfCookie();
  cookieStore.set(csrf.name, csrf.value, csrf.options);

  // Redirect based on role
  if (user.role === "CUSTOMER") {
    redirect("/dashboard");
  }
  if (user.role === "STAFF") {
    redirect("/staff");
  }
  if (user.role === "TRAVEL_AGENT") {
    redirect("/agent");
  }
  // ADMIN and SUPER_ADMIN go to admin portal
  redirect("/admin");
}

/**
 * Register action for website registration
 */
export async function registerAction(formData: FormData) {
  "use server";

  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "").trim();

  if (!name || !email || password.length < 6) {
    redirect("/register?error=1");
  }

  // Registration is SQLite-only (authoritative identity store).
  try {
    const user = await registerUser(name, email, password);
    const cookieStore = await cookies();
    cookieStore.set("session", createSessionToken(user), sessionCookieOptions());
    const csrf = issueCsrfCookie();
    cookieStore.set(csrf.name, csrf.value, csrf.options);
    redirect("/dashboard");
  } catch {
    redirect("/register?error=1");
  }
}

/**
 * Logout action - signs out from both SQLite and Firebase
 */
export async function logoutAction() {
  "use server";

  const cookieStore = await cookies();
  // Clear the session with the same attributes it was set with so browsers
  // remove it reliably, and clear the CSRF cookie too.
  cookieStore.delete("session");
  cookieStore.delete(CSRF_COOKIE);
  redirect("/");
}

/**
 * Read the CSRF token from the request header (for non-action fetches/routes).
 * Returns null when absent; callers should reject on null for state changes.
 */
export function getCsrfFromHeader(value: string | string[] | null | undefined): string | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

export { CSRF_HEADER, SESSION_MAX_AGE_SECONDS, SessionError };