import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded, getDb, mapCouponRow } from "@/lib/db";

export async function GET() {
  try {
    await requireAdmin();
    await ensureSeeded();
    const rows = getDb().prepare("SELECT * FROM coupons ORDER BY id DESC").all();
    return NextResponse.json({ coupons: rows.map(mapCouponRow) });
  } catch (err) {
    const code = err instanceof Error && err.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Admin access required." }, { status: code });
  }
}

const createCouponSchema = z.object({
  code: z.string().trim().min(3).max(24),
  description: z.string().trim().max(140).default(""),
  discount_type: z.enum(["percent", "fixed"]),
  discount_value: z.number().int().min(1),
  min_order_cents: z.number().int().min(0).default(0),
  max_uses: z.number().int().positive().nullable().optional(),
  expires_at: z.string().nullable().optional(),
});

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    await ensureSeeded();
    const parsed = createCouponSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid coupon details." }, { status: 400 });
    const db = getDb();
    const res = db
      .prepare(
        `INSERT INTO coupons (code, description, discount_type, discount_value, min_order_cents, max_uses, expires_at, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
      )
      .run(
        parsed.data.code.toUpperCase(),
        parsed.data.description,
        parsed.data.discount_type,
        parsed.data.discount_value,
        parsed.data.min_order_cents,
        parsed.data.max_uses ?? null,
        parsed.data.expires_at ?? null
      );
    const row = db.prepare("SELECT * FROM coupons WHERE id = ?").get(Number(res.lastInsertRowid))!;
    return NextResponse.json({ coupon: mapCouponRow(row) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Coupon code already exists or is invalid." }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin();
    await ensureSeeded();
    const body = (await req.json()) as { id: number; is_active: boolean };
    getDb().prepare("UPDATE coupons SET is_active = ? WHERE id = ?").run(body.is_active ? 1 : 0, body.id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to update coupon." }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireAdmin();
    await ensureSeeded();
    const id = Number(req.nextUrl.searchParams.get("id"));
    getDb().prepare("DELETE FROM coupons WHERE id = ?").run(id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to delete coupon." }, { status: 400 });
  }
}
