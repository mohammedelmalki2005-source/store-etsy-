import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded, getDb, mapProductFileRow, mapProductRow } from "@/lib/db";

const updateSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  category_id: z.number().int().positive().optional(),
  short_description: z.string().trim().min(2).max(260).optional(),
  description: z.string().trim().min(2).max(4000).optional(),
  price_cents: z.number().int().min(99).max(50000).optional(),
  compare_at_price_cents: z.number().int().min(0).nullable().optional(),
  stitch_width: z.number().int().min(10).max(600).optional(),
  stitch_height: z.number().int().min(10).max(600).optional(),
  difficulty: z.enum(["Beginner", "Easy", "Intermediate", "Advanced"]).optional(),
  fabric_recommendation: z.string().trim().max(160).optional(),
  dmc_colors: z
    .array(
      z.object({
        code: z.string().min(1),
        name: z.string().min(1),
        hex: z.string().min(4),
        skeins: z.number().int().min(1).max(20).default(1),
        symbol: z.string().min(1).max(2).default("X"),
      })
    )
    .optional(),
  images: z.array(z.object({ url: z.string().min(1), alt: z.string().default("") })).optional(),
  tags: z.array(z.string()).optional(),
  is_featured: z.boolean().optional(),
  is_bestseller: z.boolean().optional(),
  is_new_arrival: z.boolean().optional(),
  is_active: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    await ensureSeeded();
    const { id } = await context.params;
    const pid = Number(id);
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid data." }, { status: 400 });
    }
    const db = getDb();
    const d = parsed.data;
    db.prepare(
      `UPDATE products SET
         title = COALESCE(?, title),
         category_id = COALESCE(?, category_id),
         short_description = COALESCE(?, short_description),
         description = COALESCE(?, description),
         price_cents = COALESCE(?, price_cents),
         compare_at_price_cents = CASE WHEN ? THEN ? ELSE compare_at_price_cents END,
         stitch_width = COALESCE(?, stitch_width),
         stitch_height = COALESCE(?, stitch_height),
         color_count = COALESCE(?, color_count),
         difficulty = COALESCE(?, difficulty),
         fabric_recommendation = COALESCE(?, fabric_recommendation),
         dmc_colors_json = COALESCE(?, dmc_colors_json),
         images_json = COALESCE(?, images_json),
         tags_json = COALESCE(?, tags_json),
         is_featured = COALESCE(?, is_featured),
         is_bestseller = COALESCE(?, is_bestseller),
         is_new_arrival = COALESCE(?, is_new_arrival),
         is_active = COALESCE(?, is_active),
         updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      d.title ?? null,
      d.category_id ?? null,
      d.short_description ?? null,
      d.description ?? null,
      d.price_cents ?? null,
      d.compare_at_price_cents !== undefined ? 1 : 0,
      d.compare_at_price_cents ?? null,
      d.stitch_width ?? null,
      d.stitch_height ?? null,
      d.dmc_colors ? d.dmc_colors.length : null,
      d.difficulty ?? null,
      d.fabric_recommendation ?? null,
      d.dmc_colors ? JSON.stringify(d.dmc_colors) : null,
      d.images ? JSON.stringify(d.images) : null,
      d.tags ? JSON.stringify(d.tags) : null,
      d.is_featured !== undefined ? (d.is_featured ? 1 : 0) : null,
      d.is_bestseller !== undefined ? (d.is_bestseller ? 1 : 0) : null,
      d.is_new_arrival !== undefined ? (d.is_new_arrival ? 1 : 0) : null,
      d.is_active !== undefined ? (d.is_active ? 1 : 0) : null,
      pid
    );

    const row = db
      .prepare(
        `SELECT p.*, c.name as category_name, c.slug as category_slug
         FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?`
      )
      .get(pid);
    if (!row) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    const files = db
      .prepare("SELECT * FROM product_files WHERE product_id = ? ORDER BY sort_order ASC")
      .all(pid)
      .map(mapProductFileRow);
    return NextResponse.json({ product: mapProductRow(row, files) });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Admin access required." }, { status: err.message === "FORBIDDEN" ? 403 : 401 });
    }
    return NextResponse.json({ error: "Unable to update product." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    await ensureSeeded();
    const { id } = await context.params;
    const pid = Number(id);
    if (!Number.isInteger(pid) || pid <= 0) {
      return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
    }
    const force = req.nextUrl.searchParams.get("force") === "1";
    const db = getDb();

    const existing = db.prepare("SELECT id, slug FROM products WHERE id = ?").get(pid) as
      | { id: number; slug: string }
      | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const ref = db.prepare("SELECT 1 FROM order_items WHERE product_id = ? LIMIT 1").get(pid);
    if (ref && !force) {
      db.prepare("UPDATE products SET is_active = 0, updated_at = datetime('now') WHERE id = ?").run(pid);
      return NextResponse.json({ ok: true, archived: true });
    }

    db.exec("BEGIN");
    try {
      db.prepare("DELETE FROM order_items WHERE product_id = ?").run(pid);
      db.prepare("DELETE FROM products WHERE id = ?").run(pid);
      db.exec("COMMIT");
    } catch (txErr) {
      db.exec("ROLLBACK");
      throw txErr;
    }

    return NextResponse.json({ ok: true, deleted: true });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Admin access required." }, { status: err.message === "FORBIDDEN" ? 403 : 401 });
    }
    console.error("Delete product error:", err);
    return NextResponse.json({ error: "Unable to delete product." }, { status: 500 });
  }
}
