import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeeded, getDb, mapProductRow } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ items: [], ids: [] });
  await ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM wishlists w
       JOIN products p ON p.id = w.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE w.user_id = ?
       ORDER BY w.created_at DESC`
    )
    .all(user.id);
  const items = rows.map((r) => mapProductRow(r));
  return NextResponse.json({ items, ids: items.map((p) => p.id) });
}

const toggleSchema = z.object({
  productId: z.number().int().positive(),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to save patterns to your wishlist." }, { status: 401 });
  }
  const body = await req.json();
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }
  await ensureSeeded();
  const db = getDb();
  const existing = db
    .prepare("SELECT 1 FROM wishlists WHERE user_id = ? AND product_id = ?")
    .get(user.id, parsed.data.productId);
  let wished = false;
  if (existing) {
    db.prepare("DELETE FROM wishlists WHERE user_id = ? AND product_id = ?").run(
      user.id,
      parsed.data.productId
    );
  } else {
    db.prepare("INSERT OR IGNORE INTO wishlists (user_id, product_id) VALUES (?, ?)").run(
      user.id,
      parsed.data.productId
    );
    wished = true;
  }
  const ids = db
    .prepare("SELECT product_id FROM wishlists WHERE user_id = ?")
    .all(user.id)
    .map((r) => Number(r.product_id));
  return NextResponse.json({ wished, ids });
}
