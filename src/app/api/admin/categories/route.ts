import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded, getDb, mapCategoryRow } from "@/lib/db";
import { slugify } from "@/lib/format";

export async function GET() {
  try {
    await requireAdmin();
    await ensureSeeded();
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT c.*, COUNT(p.id) as product_count
         FROM categories c LEFT JOIN products p ON p.category_id = c.id
         GROUP BY c.id ORDER BY c.sort_order ASC, c.name ASC`
      )
      .all();
    return NextResponse.json({ categories: rows.map(mapCategoryRow) });
  } catch (err) {
    const code = err instanceof Error && err.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Admin access required." }, { status: code });
  }
}

const catSchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(240).default(""),
  sort_order: z.number().int().default(10),
  image_url: z.string().optional().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    await ensureSeeded();
    const parsed = catSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid category." }, { status: 400 });
    const slug = slugify(parsed.data.name);
    const db = getDb();
    const res = db
      .prepare(
        "INSERT INTO categories (name, slug, description, icon_type, image_url, sort_order) VALUES (?, ?, ?, 'heart', ?, ?)"
      )
      .run(
        parsed.data.name,
        slug,
        parsed.data.description,
        parsed.data.image_url || "/images/categories/love.jpg",
        parsed.data.sort_order
      );
    const row = db.prepare("SELECT * FROM categories WHERE id = ?").get(Number(res.lastInsertRowid))!;
    return NextResponse.json({ category: mapCategoryRow(row) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to create category (name may already exist)." }, { status: 400 });
  }
}

const patchCatSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().max(240).optional(),
  sort_order: z.number().int().optional(),
  image_url: z.string().optional().nullable(),
});

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin();
    await ensureSeeded();
    const parsed = patchCatSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid category update." }, { status: 400 });
    const db = getDb();
    const d = parsed.data;
    db.prepare(
      `UPDATE categories SET
         name = COALESCE(?, name),
         description = COALESCE(?, description),
         sort_order = COALESCE(?, sort_order),
         image_url = COALESCE(?, image_url)
       WHERE id = ?`
    ).run(d.name ?? null, d.description ?? null, d.sort_order ?? null, d.image_url ?? null, d.id);
    const row = db
      .prepare(
        `SELECT c.*, COUNT(p.id) as product_count
         FROM categories c LEFT JOIN products p ON p.category_id = c.id
         WHERE c.id = ? GROUP BY c.id`
      )
      .get(d.id);
    if (!row) return NextResponse.json({ error: "Category not found." }, { status: 404 });
    return NextResponse.json({ category: mapCategoryRow(row) });
  } catch {
    return NextResponse.json({ error: "Unable to update category." }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireAdmin();
    await ensureSeeded();
    const id = Number(req.nextUrl.searchParams.get("id"));
    const db = getDb();
    const used = db.prepare("SELECT 1 FROM products WHERE category_id = ? LIMIT 1").get(id);
    if (used) {
      return NextResponse.json(
        { error: "Cannot delete a category that still has patterns assigned." },
        { status: 400 }
      );
    }
    db.prepare("DELETE FROM categories WHERE id = ?").run(id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to delete category." }, { status: 400 });
  }
}
