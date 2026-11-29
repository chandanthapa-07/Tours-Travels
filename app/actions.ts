"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { registerUser, verifyUser, createSessionToken } from "@/lib/auth";

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  const user = await verifyUser(email, password);
  if (!user) redirect("/login?error=1");
  const cookieStore = await cookies();
  cookieStore.set("session", createSessionToken(user), { httpOnly: true, path: "/" });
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
  cookieStore.set("session", createSessionToken(user), { httpOnly: true, path: "/" });
  redirect("/dashboard");
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete("session");
  redirect("/");
}
