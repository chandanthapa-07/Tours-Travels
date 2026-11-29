import { redirect } from "next/navigation";
import { getSessionUser, type Role, type User } from "@/lib/auth";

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

export async function requireUser(): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(roles: Role[]): Promise<User> {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/dashboard");
  return user;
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