import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import crypto from "crypto";
import { getDb, nowSec } from "./db";
import { firebaseConfig, initializeFirebase, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail, getIdToken } from "./firebase";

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
    creationTime: string;
    lastSignInTime: string;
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

/**
 * Sign in with email and password using Firebase
 * @param email User email
 * @param password User password
 * @returns User credential or error
 */
export async function signInWithFirebase(
  email: string,
  password: string
): Promise<{ user: FirebaseUser | null; error: string | null }> {
  try {
    const result = await signInWithEmailAndPassword(email, password);
    return result;
  } catch (error: any) {
    return { user: null, error: error.message || "Firebase sign in failed" };
  }
}

/**
 * Sign up with email and password using Firebase
 * @param email User email
 * @param password User password
 * @param displayName User display name
 * @returns User credential or error
 */
export async function registerWithFirebase(
  email: string,
  password: string,
  displayName?: string
): Promise<{ user: FirebaseUser | null; error: string | null }> {
  try {
    const result = await createUserWithEmailAndPassword(email, password, displayName);
    return result;
  } catch (error: any) {
    return { user: null, error: error.message || "Firebase registration failed" };
  }
}

/**
 * Sign out current user from Firebase
 */
export async function firebaseSignOut(): Promise<{ success: boolean; error: string | null }> {
  try {
    const result = await signOut();
    return { success: result.success, error: result.error };
  } catch (error: any) {
    return { success: false, error: error.message || "Firebase sign out failed" };
  }
}

/**
 * Send password reset email using Firebase
 * @param email User email
 */
export async function firebaseSendPasswordResetEmail(
  email: string
): Promise<{ success: boolean; error: string | null }> {
  try {
    const result = await sendPasswordResetEmail(email);
    return { success: result.success, error: result.error };
  } catch (error: any) {
    return { success: false, error: error.message || "Firebase password reset failed" };
  }
}

/**
 * Get current user ID token from Firebase
 */
export async function firebaseGetIdToken(): Promise<{ token: string | null; error: string | null }> {
  try {
    const result = await getIdToken();
    return { token: result.token, error: result.error };
  } catch (error: any) {
    return { token: null, error: error.message || "Firebase get token failed" };
  }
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

export async function verifyUser(email: string, password: string): Promise<User | null> {
  // Try SQLite first (existing backend)
  const sqlUser = verifyUserSQLite(email, password);
  if (sqlUser) return sqlUser;

  // Try Firebase (new backend integration)
  const firebaseResult = await signInWithFirebase(email, password);
  if (firebaseResult.user) {
    // Convert Firebase user to our User type
    return {
      id: firebaseResult.user.uid,
      name: firebaseResult.user.displayName || email.split("@")[0] || "Owner",
      email: firebaseResult.user.email || email,
      passwordHash: "",
      role: "ADMIN", // Owner role by default
      status: "ACTIVE",
      phone: null,
      address: null,
      avatar: null,
      createdAt: Date.now() / 1000,
      updatedAt: Date.now() / 1000,
    };
  }

  return null;
}

/**
 * Verify user credentials via SQLite (existing method)
 * @param email User email
 * @param password User password
 * @returns User object or null
 */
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

export async function getUserById(id: string): Promise<User | null> {
  const row = getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) as User | undefined;
  return row ?? null;
}

export async function getSessionUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;
  if (!token) return null;

  try {
    const decoded = Buffer.from(token, "base64").toString("utf8");
    const { id } = JSON.parse(decoded);
    // Try SQLite first
    const user = await getUserById(id);
    if (user && user.status === "ACTIVE") return user;

    // Try Firebase - check if user exists in our system with Firebase UID
    // If session contains Firebase uid, we can still authenticate
    // For now, return null if not in SQLite
    return null;
  } catch {
    return null;
  }
}

export function createSessionToken(user: User) {
  return Buffer.from(JSON.stringify({ id: user.id, role: user.role })).toString("base64");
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
 * Tries both SQLite and Firebase authentication
 */
export async function loginAction(formData: FormData) {
  "use server";

  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "").trim();

  if (!email || !password) {
    redirect("/login?error=1");
  }

  // Try authentication (SQLite + Firebase)
  const user = await verifyUser(email, password);

  if (!user) {
    redirect("/login?error=1");
  }

  const cookieStore = await cookies();
  cookieStore.set("session", createSessionToken(user), { httpOnly: true, path: "/" });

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

  // Try registration (SQLite first, then Firebase)
  try {
    const user = await registerUser(name, email, password);
    const cookieStore = await cookies();
    cookieStore.set("session", createSessionToken(user), { httpOnly: true, path: "/" });
    redirect("/dashboard");
  } catch (error: any) {
    // If SQLite registration fails, try Firebase
    try {
      const firebaseResult = await registerWithFirebase(email, password, name);
      if (firebaseResult.user) {
        // Create user in SQLite for consistency
        try {
          await registerUser(name, email, password);
        } catch {}
        const cookieStore = await cookies();
        cookieStore.set("session", createSessionToken({
          id: crypto.randomUUID(),
          name,
          email,
          passwordHash: "",
          role: "ADMIN",
          status: "ACTIVE",
          phone: null,
          address: null,
          avatar: null,
          createdAt: Date.now() / 1000,
          updatedAt: Date.now() / 1000,
        } as User), { httpOnly: true, path: "/" });
        redirect("/admin");
      } else {
        redirect("/register?error=1");
      }
    } catch (firebaseError: any) {
      redirect("/register?error=1");
    }
  }
}

/**
 * Logout action - signs out from both SQLite and Firebase
 */
export async function logoutAction() {
  "use server";

  // Sign out from Firebase
  await firebaseSignOut();

  // Clear session cookie
  const cookieStore = await cookies();
  cookieStore.delete("session");
  redirect("/");
}