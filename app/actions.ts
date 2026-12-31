"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import crypto from "crypto";
import { registerUser, verifyUser, createSessionToken } from "@/lib/auth";
import { sessionCookieOptions } from "@/lib/session";
import { issueCsrfCookie, CSRF_COOKIE } from "@/lib/csrf";
import { getDb, nowSec } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  const user = await verifyUser(email, password);
  if (!user) redirect("/login?error=1");
  const cookieStore = await cookies();
  cookieStore.set("session", createSessionToken(user), sessionCookieOptions());
  const csrf = issueCsrfCookie();
  cookieStore.set(csrf.name, csrf.value, csrf.options);
  if (user.role === "CUSTOMER") redirect("/dashboard");
  if (user.role === "STAFF") redirect("/staff");
  if (user.role === "TRAVEL_AGENT") redirect("/agent");
  redirect("/admin");
}

export async function registerAction(formData: FormData) {
  const name = String(formData.get("name") || "");
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  if (!name || !email || password.length < 6) redirect("/register?error=1");
  const user = await registerUser(name, email, password);
  const cookieStore = await cookies();
  cookieStore.set("session", createSessionToken(user), sessionCookieOptions());
  const csrf = issueCsrfCookie();
  cookieStore.set(csrf.name, csrf.value, csrf.options);
  redirect("/dashboard");
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete("session");
  cookieStore.delete(CSRF_COOKIE);
  redirect("/");
}

export async function submitContactAction(formData: FormData) {
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const subject = String(formData.get("subject") || "").trim();
  const message = String(formData.get("message") || "").trim();
  if (!name || !email || !message) redirect("/contact?error=1");
  const id = crypto.randomUUID();
  getDb()
    .prepare(
      "INSERT INTO contactEnquiries (id,name,email,subject,message,status,createdAt) VALUES (?,?,?,?,?,?,?)"
    )
    .run(id, name, email, subject || null, message, "PENDING", nowSec());
  logAudit(null, "contact.create", "contactEnquiry", id);
  redirect("/contact?sent=1");
}
