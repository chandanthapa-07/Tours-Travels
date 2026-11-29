import { cookies } from "next/headers";
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";

const USERS_FILE = path.join(process.cwd(), "data", "users.json");

export type Role = "SUPER_ADMIN" | "ADMIN" | "STAFF" | "TRAVEL_AGENT" | "CUSTOMER";

export type User = { id: string; name: string; email: string; passwordHash: string; role: Role };

async function readUsers(): Promise<User[]> {
  try {
    const raw = await fs.readFile(USERS_FILE, "utf8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

async function writeUsers(users: User[]) {
  await fs.mkdir(path.dirname(USERS_FILE), { recursive: true });
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2));
}

function hashPassword(password: string, salt: string) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

export async function registerUser(name: string, email: string, password: string, role: Role = "CUSTOMER") {
  const users = await readUsers();
  if (users.find((u) => u.email === email)) throw new Error("Email already registered");
  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = `${salt}:${hashPassword(password, salt)}`;
  const user: User = { id: crypto.randomUUID(), name, email, passwordHash, role };
  users.push(user);
  await writeUsers(users);
  return user;
}

export async function verifyUser(email: string, password: string): Promise<User | null> {
  const users = await readUsers();
  const user = users.find((u) => u.email === email);
  if (!user) return null;
  const [salt, hash] = user.passwordHash.split(":");
  const computed = hashPassword(password, salt);
  if (!crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(computed, "hex"))) return null;
  return user;
}

export async function getSessionUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;
  if (!token) return null;
  try {
    const decoded = Buffer.from(token, "base64").toString("utf8");
    const { id } = JSON.parse(decoded);
    const users = await readUsers();
    return users.find((u) => u.id === id) ?? null;
  } catch {
    return null;
  }
}

export function createSessionToken(user: User) {
  return Buffer.from(JSON.stringify({ id: user.id, role: user.role })).toString("base64");
}
