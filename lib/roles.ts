import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getSessionUser, type Role, type User } from "./auth";
import type { SafeUser } from "./auth";
export type { Role, User } from "./auth";
export type { SafeUser } from "./auth";
import { verifyIdToken } from "./firebase-token";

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
  return getSessionUser();
}

export async function requireUser(): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(roles: Role[]): Promise<User>;
export async function requireRole(roles: Role[], user: User): Promise<User>;
export async function requireRole(roles: Role[], user?: User): Promise<User> {
  const resolved = user ?? (await getSessionUser());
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

/**
 * Verify a Firebase ID token issued to a browser/Android client and resolve the
 * user's database role. Privileged server endpoints MUST call this instead of
 * trusting any client-supplied role claim.
 */
export async function requireRoleFromToken(
  roles: Role[],
  idToken: string | null | undefined
): Promise<User> {
  const user = await getSessionUserFromIdToken(idToken);
  if (!user) throw new Error("Unauthorized");
  if (!roles.includes(user.role)) throw new Error("Forbidden");
  return user;
}

async function getSessionUserFromIdToken(
  idToken: string | null | undefined
): Promise<User | null> {
  if (!idToken) return null;
  const claims = await verifyIdToken(idToken);
  if (!claims?.uid) return null;
  const { getDb } = await import("./db");
  const row = getDb()
    .prepare("SELECT * FROM users WHERE firebaseUid = ?")
    .get(claims.uid as string) as
    | (User & { firebaseUid?: string })
    | undefined;
  if (!row || row.status !== "ACTIVE") return null;
  return row;
}