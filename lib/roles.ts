import { redirect } from "next/navigation";
import type { Role, User } from "./auth";
// Type-only imports keep this module loadable in environments without node:sqlite.
// Runtime access to the SQLite session helpers is done lazily inside the functions
// that need it (server-only context).

// Lazy runtime accessor to avoid a hard dependency on node:sqlite at import time.
async function getSessionUserRuntime(): Promise<User | null> {
  const { getSessionUser } = await import("./auth");
  return getSessionUser();
}

const ADMIN_ROLES: Role[] = ["SUPER_ADMIN", "ADMIN"];
const STAFF_ROLES: Role[] = ["SUPER_ADMIN", "ADMIN", "STAFF"];
const AGENT_ROLES: Role[] = ["SUPER_ADMIN", "ADMIN", "TRAVEL_AGENT"];

export function isAdmin(role: Role) {
  return ADMIN_ROLES.includes(role);
}
export function isStaff(role: Role) {
  return STAFF_ROLES.includes(role);
}
export function isAgent(role: Role) {
  return AGENT_ROLES.includes(role);
}

export async function getSessionUserWithToken(): Promise<User | null> {
  return getSessionUserRuntime();
}

export async function requireUser(): Promise<User> {
  const user = await getSessionUserRuntime();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(roles: Role[]): Promise<User>;
export async function requireRole(roles: Role[], user: User): Promise<User>;
export async function requireRole(roles: Role[], user?: User): Promise<User> {
  const resolved = user ?? (await getSessionUserRuntime());
  if (!resolved) redirect("/login");
  if (!roles.includes(resolved.role)) redirect("/dashboard");
  return resolved;
}

export async function requireAdmin(): Promise<User> {
  return requireRole(ADMIN_ROLES);
}

export async function requireStaff(): Promise<User> {
  return requireRole(STAFF_ROLES);
}

export type BookingRow = {
  id: string;
  customerId: string;
  assignedStaffId: string | null;
};

export function canAccessBooking(user: User, booking: BookingRow): boolean {
  if (isAdmin(user.role)) return true;
  if (user.role === "CUSTOMER") return booking.customerId === user.id;
  if (user.role === "TRAVEL_AGENT") return booking.customerId === user.id;
  if (user.role === "STAFF") return booking.assignedStaffId === user.id;
  return false;
}

export function canManageContent(user: User) {
  return user.role === "SUPER_ADMIN" || user.role === "ADMIN";
}

export function canModerateReviews(user: User) {
  return user.role === "SUPER_ADMIN" || user.role === "ADMIN";
}

export function canManageUsers(user: User) {
  return user.role === "SUPER_ADMIN" || user.role === "ADMIN";
}

export function canManageStaff(user: User) {
  return user.role === "SUPER_ADMIN" || user.role === "ADMIN";
}

export function canAccessAuditLog(user: User) {
  return user.role === "SUPER_ADMIN" || user.role === "ADMIN";
}

// ---------------------------------------------------------------------------
// Firebase (shared website/Android) authorization helpers.
//
// These require a verified Firebase ID token and resolve the authoritative
// role from Firestore users/{uid}. They fail closed: missing mappings, invalid
// roles, inactive accounts, and verification/infrastructure failures all deny.
// ---------------------------------------------------------------------------

export type FirebaseAuthFailureCode =
  | "unauthorized" // 401: missing/invalid/expired token
  | "forbidden" // 403: valid identity, insufficient role
  | "unavailable"; // 503: auth infrastructure / mapping lookup failure

export class FirebaseAuthorizationError extends Error {
  constructor(
    message: string,
    public status: 401 | 403 | 503,
    public code: FirebaseAuthFailureCode,
    public detail?: string,
  ) {
    super(message);
    this.name = "FirebaseAuthorizationError";
  }
}

export interface FirebasePrincipal {
  uid: string;
  role: Role;
  status: string;
  email: string | null;
  provider: string | null;
}

export type FirebaseVerifyResult =
  | { ok: true; principal: FirebasePrincipal }
  | { ok: false; status: 401 | 403 | 503; code: FirebaseAuthFailureCode; message: string };

/**
 * Verify the bearer token and resolve the Firestore role mapping.
 * Returns a discriminated result so callers can map to HTTP status codes
 * without conflating "no mapping" (401/403) with "Firestore unavailable" (503).
 */
export async function verifyFirebaseRequest(
  idToken: string | null | undefined,
): Promise<FirebaseVerifyResult> {
  if (!idToken) {
    return { ok: false, status: 401, code: "unauthorized", message: "Missing authentication token." };
  }
  let principal: FirebasePrincipal;
  try {
    const { verifyRequestToken } = await import("./firestore-service");
    principal = await verifyRequestToken(idToken);
  } catch (e) {
    const code = (e as { code?: string })?.code;
    // Firestore/infrastructure errors surface as unavailable; authz denials as forbidden.
    if (code === "permission-denied" || code === "not-found" || code === "failed-precondition") {
      // A missing/invalid mapping or rules denial: treat as unauthenticated/forbidden.
      return { ok: false, status: 401, code: "unauthorized", message: "Authentication or mapping invalid." };
    }
    return { ok: false, status: 503, code: "unavailable", message: "Authorization service unavailable." };
  }
  return { ok: true, principal };
}

export async function requireFirebaseUser(
  idToken: string | null | undefined,
): Promise<FirebasePrincipal> {
  const res = await verifyFirebaseRequest(idToken);
  if (!res.ok) throw new FirebaseAuthorizationError(res.message, res.status, res.code);
  return res.principal;
}

export async function requireFirebaseRole(
  idToken: string | null | undefined,
  allowedRoles: Role[],
): Promise<FirebasePrincipal> {
  const user = await requireFirebaseUser(idToken);
  if (!allowedRoles.includes(user.role)) {
    throw new FirebaseAuthorizationError("Insufficient permissions.", 403, "forbidden");
  }
  return user;
}

export async function requireFirebaseAdmin(
  idToken: string | null | undefined,
): Promise<FirebasePrincipal> {
  return requireFirebaseRole(idToken, ["SUPER_ADMIN", "ADMIN"]);
}

export async function requireFirebaseSuperAdmin(
  idToken: string | null | undefined,
): Promise<FirebasePrincipal> {
  return requireFirebaseRole(idToken, ["SUPER_ADMIN"]);
}

// Legacy helper retained for compatibility but now delegates to the strict
// verifier and resolves the Firestore mapping (never SQLite, never default).
export async function requireRoleFromToken(
  roles: Role[],
  idToken: string | null | undefined,
): Promise<FirebasePrincipal> {
  return requireFirebaseRole(idToken, roles);
}
