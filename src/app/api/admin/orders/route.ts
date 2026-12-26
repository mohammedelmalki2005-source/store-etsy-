import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded, getDb, mapOrderRow } from "@/lib/db";

export async function GET() {
  try {
    await requireAdmin();
    await ensureSeeded();
    const db = getDb();
    const rows = db.prepare("SELECT * FROM orders ORDER BY created_at DESC, id DESC").all();
    const orders = rows.map((r) => {
      const items = db
        .prepare("SELECT * FROM order_items WHERE order_id = ?")
        .all(Number(r.id))
        .map((ir) => ({
          id: Number(ir.id),
          order_id: Number(ir.order_id),
          product_id: Number(ir.product_id),
          product_title_snapshot: String(ir.product_title_snapshot),
          product_image_snapshot: String(ir.product_image_snapshot),
          unit_price_cents: Number(ir.unit_price_cents),
          download_count: Number(ir.download_count || 0),
          last_downloaded_at: ir.last_downloaded_at ? String(ir.last_downloaded_at) : null,
        }));
      return mapOrderRow(r, items);
    });
    return NextResponse.json({ orders });
  } catch (err) {
    const code = err instanceof Error && err.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Admin access required." }, { status: code });
  }
}

const patchSchema = z.object({
  id: z.number().int().positive(),
  status: z.enum(["pending", "paid", "failed", "refunded"]),
});

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin();
    await ensureSeeded();
    const parsed = patchSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
    const db = getDb();
    db.prepare(
      "UPDATE orders SET status = ?, paid_at = CASE WHEN ? = 'paid' AND paid_at IS NULL THEN datetime('now') ELSE paid_at END WHERE id = ?"
    ).run(parsed.data.status, parsed.data.status, parsed.data.id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to update order." }, { status: 400 });
  }
}
