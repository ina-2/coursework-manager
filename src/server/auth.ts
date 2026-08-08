import "server-only";

import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./database";
import type { UserProfile } from "@/types/coursework";

const SESSION_COOKIE = "coursework_session";
const SESSION_SECONDS = 60 * 60 * 24 * 7;

type UserRow = { id: string; email: string; password_hash: string; name: string; role: "student" | "teacher"; avatar_url: string; bio: string };

export function verifyCredentials(email: string, password: string) {
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email.trim().toLowerCase()) as UserRow | undefined;
  if (!user) return null;
  const [salt, stored] = user.password_hash.split(":");
  const candidate = scryptSync(password, salt, 64);
  if (!timingSafeEqual(candidate, Buffer.from(stored, "hex"))) return null;
  return toProfile(user);
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_SECONDS * 1000);
  db.prepare("INSERT INTO sessions VALUES (?,?,?)").run(token, userId, expires.toISOString());
  const store = await cookies();
  store.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_SECONDS });
}

export async function deleteSession() {
  const store = await cookies(); const token = store.get(SESSION_COOKIE)?.value;
  if (token) db.prepare("DELETE FROM sessions WHERE id = ?").run(token);
  store.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<UserProfile | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = db.prepare(`SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.id=? AND s.expires_at>?`).get(token,new Date().toISOString()) as UserRow | undefined;
  return row ? toProfile(row) : null;
}

export async function requireUser() {
  const user = await getCurrentUser(); if (!user) throw new Error("UNAUTHENTICATED"); return user;
}

function toProfile(row: UserRow): UserProfile { return { id: row.id, name: row.name, role: row.role, avatarUrl: row.avatar_url, bio: row.bio }; }
