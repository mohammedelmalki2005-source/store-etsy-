import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, GUEST_CART_COOKIE_NAME } from "@/lib/auth";
import { ensureSeeded, getDb, mapProductRow } from "@/lib/db";

async function loadCartItems(userId: number | null, sessionKey: string | null) {
  await ensureSeeded();
  const db = getDb();
  if (!userId && !sessionKey) return [];
  const rows = userId
    ? db
        .prepare(
          `SELECT ci.id as cart_item_id, p.*, c.name as category_name, c.slug as category_slug
           FROM cart_items ci
           JOIN products p ON p.id = ci.product_id
           JOIN categories c ON c.id = p.category_id
           WHERE ci.user_id = ? AND p.is_active = 1
           ORDER BY ci.created_at DESC`
        )
        .all(userId)
    : db
        .prepare(
          `SELECT ci.id as cart_item_id, p.*, c.name as category_name, c.slug as category_slug
           FROM cart_items ci
           JOIN products p ON p.id = ci.product_id
           JOIN categories c ON c.id = p.category_id
           WHERE ci.session_key = ? AND p.is_active = 1
           ORDER BY ci.created_at DESC`
        )
        .all(sessionKey);
  return rows.map((r) => mapProductRow(r));
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  const guestKey = req.cookies.get(GUEST_CART_COOKIE_NAME)?.value || null;
  const items = await loadCartItems(user?.id ?? null, user ? null : guestKey);
  const subtotal_cents = items.reduce((sum, p) => sum + p.price_cents, 0);
  return NextResponse.json({ items, subtotal_cents, count: items.length });
}

const addSchema = z.object({
  productId: z.number().int().positive(),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json();
  const parsed = addSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }
  const db = getDb();
  const prod = db.prepare("SELECT id, is_active FROM products WHERE id = ?").get(parsed.data.productId);
  if (!prod || !prod.is_active) {
    return NextResponse.json({ error: "Pattern not found." }, { status: 404 });
  }

  const user = await getCurrentUser();
  let guestKey = req.cookies.get(GUEST_CART_COOKIE_NAME)?.value || "";
  let createdGuestCookie = false;

  if (user) {
    db.prepare("INSERT OR IGNORE INTO cart_items (user_id, product_id) VALUES (?, ?)").run(
      user.id,
      parsed.data.productId
    );
  } else {
    if (!guestKey) {
      guestKey = crypto.randomBytes(20).toString("hex");
      createdGuestCookie = true;
    }
    db.prepare("INSERT OR IGNORE INTO cart_items (session_key, product_id) VALUES (?, ?)").run(
      guestKey,
      parsed.data.productId
    );
  }

  const items = await loadCartItems(user?.id ?? null, user ? null : guestKey);
  const subtotal_cents = items.reduce((sum, p) => sum + p.price_cents, 0);
  const res = NextResponse.json({ items, subtotal_cents, count: items.length });
  if (createdGuestCookie) {
    res.cookies.set(GUEST_CART_COOKIE_NAME, guestKey, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return res;
}

export async function DELETE(req: NextRequest) {
  await ensureSeeded();
  const productIdParam = req.nextUrl.searchParams.get("productId");
  const clearAll = req.nextUrl.searchParams.get("clear") === "1";
  const user = await getCurrentUser();
  const guestKey = req.cookies.get(GUEST_CART_COOKIE_NAME)?.value || null;
  const db = getDb();

  if (clearAll) {
    if (user) db.prepare("DELETE FROM cart_items WHERE user_id = ?").run(user.id);
    else if (guestKey) db.prepare("DELETE FROM cart_items WHERE session_key = ?").run(guestKey);
  } else if (productIdParam) {
    const pid = Number(productIdParam);
    if (user) db.prepare("DELETE FROM cart_items WHERE user_id = ? AND product_id = ?").run(user.id, pid);
    else if (guestKey) db.prepare("DELETE FROM cart_items WHERE session_key = ? AND product_id = ?").run(guestKey, pid);
  }

  const items = await loadCartItems(user?.id ?? null, user ? null : guestKey);
  const subtotal_cents = items.reduce((sum, p) => sum + p.price_cents, 0);
  return NextResponse.json({ items, subtotal_cents, count: items.length });
}
