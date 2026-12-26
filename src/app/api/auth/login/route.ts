import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureSeeded, getDb, mapUserRow } from "@/lib/db";
import { verifyPassword } from "@/lib/security";
import {
  attachSessionCookie,
  createSession,
  GUEST_CART_COOKIE_NAME,
  mergeGuestCartIntoUser,
} from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email."),
  password: z.string().min(1, "Password is required."),
});

export async function POST(req: NextRequest) {
  try {
    await ensureSeeded();
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a valid email and password." }, { status: 400 });
    }

    const db = getDb();
    const row = db.prepare("SELECT * FROM users WHERE email = ?").get(parsed.data.email);
    if (!row || !verifyPassword(parsed.data.password, String(row.password_hash))) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const userId = Number(row.id);
    const guestKey = req.cookies.get(GUEST_CART_COOKIE_NAME)?.value;
    if (guestKey) {
      await mergeGuestCartIntoUser(guestKey, userId);
    }

    const { token, expiresAt } = await createSession(userId);
    const response = NextResponse.json({ user: mapUserRow(row) });
    attachSessionCookie(response, token, expiresAt, req);
    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
