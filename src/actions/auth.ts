"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  clearLoginFailures,
  createSession,
  destroySession,
  hashPassword,
  loginThrottled,
  recordLoginFailure,
  verifyPassword,
} from "@/lib/auth";
import { EMAIL_RE, PHONE_RE, str, type ActionState } from "@/lib/validation";

export async function registerAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const name = str(fd, "name", 80);
  const email = str(fd, "email", 160).toLowerCase();
  const phone = str(fd, "phone", 20);
  const password = str(fd, "password", 200);
  const confirm = str(fd, "confirm", 200);

  if (name.length < 2) return { error: "Please enter your full name." };
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address." };
  if (phone && !PHONE_RE.test(phone)) return { error: "Please enter a valid phone number." };
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password))
    return { error: "Password must be at least 8 characters and include a letter and a number." };
  if (password !== confirm) return { error: "Passwords do not match." };

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length) return { error: "An account with this email already exists." };

  const [user] = await db
    .insert(users)
    .values({ name, email, phone: phone || null, passwordHash: await hashPassword(password) })
    .returning({ id: users.id });
  await createSession(user.id);
  redirect("/dashboard");
}

export async function loginAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const email = str(fd, "email", 160).toLowerCase();
  const password = str(fd, "password", 200);
  const next = str(fd, "next", 200);
  if (!EMAIL_RE.test(email) || !password) return { error: "Enter your email and password." };
  if (loginThrottled(email)) return { error: "Too many failed attempts. Please try again in a few minutes." };

  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const ok = user ? await verifyPassword(password, user.passwordHash) : false;
  if (!user || !ok) {
    recordLoginFailure(email);
    return { error: "Invalid email or password." };
  }
  if (user.status !== "active") return { error: "This account has been suspended." };

  clearLoginFailures(email);
  await createSession(user.id);
  // only allow same-site relative redirects
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : user.role === "admin" ? "/admin" : "/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
