import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ensureSeeded, getDb, mapUserRow } from "./db";
import { generateSessionToken, hashToken } from "./security";
import type { User } from "./types";

export const SESSION_COOKIE_NAME = "crosslab_session";
export const GUEST_CART_COOKIE_NAME = "crosslab_cart";
const SESSION_DAYS = 14;

export async function createSession(userId: number): Promise<{ token: string; expiresAt: Date }> {
  await ensureSeeded();
  const db = getDb();
  const token = generateSessionToken();
  const hashed = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000);
  db.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)").run(
    hashed,
    userId,
    expiresAt.toISOString()
  );
  return { token, expiresAt };
}

export function isHttpsRequest(req?: Request): boolean {
  if (process.env.FORCE_SECURE_COOKIES === "true") return true;
  if (!req) return false;
  const proto = req.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return req.url.startsWith("https://");
}

export function attachSessionCookie(res: NextResponse, token: string, expiresAt: Date, req?: Request) {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(req),
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: NextResponse, req?: Request) {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(req),
    path: "/",
    maxAge: 0,
  });
}

export async function deleteSessionByToken(token: string) {
  await ensureSeeded();
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE id = ?").run(hashToken(token));
}

export async function getCurrentUser(): Promise<User | null> {
  await ensureSeeded();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const db = getDb();
  const hashed = hashToken(token);
  const row = db
    .prepare(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = ? AND datetime(s.expires_at) > datetime('now')`
    )
    .get(hashed);
  if (!row) return null;
  return mapUserRow(row);
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  if (user.role !== "admin") throw new Error("FORBIDDEN");
  return user;
}

export async function getOrCreateGuestCartKey(): Promise<string> {
  const cookieStore = await cookies();
  return cookieStore.get(GUEST_CART_COOKIE_NAME)?.value || "";
}

export async function mergeGuestCartIntoUser(sessionKey: string, userId: number) {
  if (!sessionKey) return;
  await ensureSeeded();
  const db = getDb();
  const items = db
    .prepare("SELECT product_id FROM cart_items WHERE session_key = ?")
    .all(sessionKey) as { product_id: number }[];
  for (const item of items) {
    db.prepare("INSERT OR IGNORE INTO cart_items (user_id, product_id) VALUES (?, ?)").run(
      userId,
      item.product_id
    );
  }
  db.prepare("DELETE FROM cart_items WHERE session_key = ?").run(sessionKey);
}
