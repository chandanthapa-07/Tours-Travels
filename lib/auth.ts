import { cookies } from "next/headers";
import crypto from "crypto";
import { getDb, nowSec } from "./db";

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
    const user = await getUserById(id);
    if (!user || user.status !== "ACTIVE") return null;
    return user;
  } catch {
    return null;
  }
}

export function createSessionToken(user: User) {
  return Buffer.from(JSON.stringify({ id: user.id, role: user.role })).toString("base64");
}