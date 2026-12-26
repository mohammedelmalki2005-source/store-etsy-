import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureSeeded, getDb, mapUserRow } from "@/lib/db";
import { hashPassword } from "@/lib/security";
import {
  attachSessionCookie,
  createSession,
  GUEST_CART_COOKIE_NAME,
  mergeGuestCartIntoUser,
} from "@/lib/auth";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name.").max(80),
  email: z.string().trim().email("Please enter a valid email address.").max(120),
  password: z.string().min(6, "Password must be at least 6 characters.").max(100),
});

export async function POST(req: NextRequest) {
  try {
    await ensureSeeded();
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details." },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(parsed.data.email);
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists. Try signing in." },
        { status: 409 }
      );
    }

    const hash = hashPassword(parsed.data.password);
    const res = db
      .prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'customer')")
      .run(parsed.data.name, parsed.data.email.toLowerCase(), hash);
    const userId = Number(res.lastInsertRowid);

    const guestKey = req.cookies.get(GUEST_CART_COOKIE_NAME)?.value;
    if (guestKey) {
      await mergeGuestCartIntoUser(guestKey, userId);
    }

    const { token, expiresAt } = await createSession(userId);
    const userRow = db.prepare("SELECT * FROM users WHERE id = ?").get(userId)!;
    const response = NextResponse.json({ user: mapUserRow(userRow) }, { status: 201 });
    attachSessionCookie(response, token, expiresAt, req);
    return response;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Unable to create account right now." }, { status: 500 });
  }
}
