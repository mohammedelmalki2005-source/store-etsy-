import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded, getDb, mapProductFileRow, mapProductRow } from "@/lib/db";
import { slugify } from "@/lib/format";
import { generateAllPatternPdfFiles } from "@/lib/pdf-generator";

export async function GET() {
  try {
    await requireAdmin();
    await ensureSeeded();
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT p.*, c.name as category_name, c.slug as category_slug
         FROM products p
         JOIN categories c ON c.id = p.category_id
         ORDER BY p.id DESC`
      )
      .all();
    const products = rows.map((r) => {
      const files = db
        .prepare("SELECT * FROM product_files WHERE product_id = ? ORDER BY sort_order ASC, id ASC")
        .all(Number(r.id))
        .map(mapProductFileRow);
      return mapProductRow(r, files);
    });
    return NextResponse.json({ products });
  } catch (err) {
    const code = err instanceof Error && err.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Admin access required." }, { status: code });
  }
}

const createProductSchema = z.object({
  title: z.string().trim().min(2).max(120),
  category_id: z.number().int().positive(),
  short_description: z.string().trim().min(4).max(260),
  description: z.string().trim().min(8).max(4000),
  price_cents: z.number().int().min(99).max(50000),
  compare_at_price_cents: z.number().int().min(0).nullable().optional(),
  stitch_width: z.number().int().min(10).max(600),
  stitch_height: z.number().int().min(10).max(600),
  difficulty: z.enum(["Beginner", "Easy", "Intermediate", "Advanced"]),
  fabric_recommendation: z.string().trim().min(2).max(160),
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
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        alt: z.string().default("CrossLab cross-stitch pattern"),
      })
    )
    .optional(),
  tags: z.array(z.string()).optional(),
  is_featured: z.boolean().optional(),
  is_bestseller: z.boolean().optional(),
  is_new_arrival: z.boolean().optional(),
  auto_generate_pdfs: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    await ensureSeeded();
    const body = await req.json();
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product details." },
        { status: 400 }
      );
    }

    const db = getDb();
    const cat = db.prepare("SELECT id, name FROM categories WHERE id = ?").get(parsed.data.category_id) as
      | { id: number; name: string }
      | undefined;
    if (!cat) return NextResponse.json({ error: "Selected category not found." }, { status: 400 });

    let slug = slugify(parsed.data.title) || "cross-stitch-pattern";
    if (db.prepare("SELECT id FROM products WHERE slug = ?").get(slug)) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const dmcColors =
      parsed.data.dmc_colors && parsed.data.dmc_colors.length > 0
        ? parsed.data.dmc_colors
        : [
            { code: "321", name: "Christmas Red", hex: "#C72B3B", skeins: 1, symbol: "R" },
            { code: "814", name: "Garnet Dark", hex: "#7B0D28", skeins: 1, symbol: "B" },
            { code: "502", name: "Blue Green", hex: "#5B9071", skeins: 1, symbol: "G" },
            { code: "3865", name: "Winter White", hex: "#F9F7F1", skeins: 1, symbol: "o" },
          ];
    const images =
      parsed.data.images && parsed.data.images.length > 0
        ? parsed.data.images
        : [{ url: "/images/hoop-flatlay.jpg", alt: parsed.data.title }];

    const res = db
      .prepare(
        `INSERT INTO products (
          title, slug, category_id, short_description, description, price_cents, compare_at_price_cents,
          stitch_width, stitch_height, color_count, difficulty, fabric_recommendation,
          dmc_colors_json, images_json, tags_json, is_featured, is_bestseller, is_new_arrival, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
      )
      .run(
        parsed.data.title,
        slug,
        cat.id,
        parsed.data.short_description,
        parsed.data.description,
        parsed.data.price_cents,
        parsed.data.compare_at_price_cents || null,
        parsed.data.stitch_width,
        parsed.data.stitch_height,
        dmcColors.length,
        parsed.data.difficulty,
        parsed.data.fabric_recommendation,
        JSON.stringify(dmcColors),
        JSON.stringify(images),
        JSON.stringify(parsed.data.tags || []),
        parsed.data.is_featured ? 1 : 0,
        parsed.data.is_bestseller ? 1 : 0,
        parsed.data.is_new_arrival ? 1 : 0
      );

    const productId = Number(res.lastInsertRowid);

    if (parsed.data.auto_generate_pdfs !== false) {
      const files = await generateAllPatternPdfFiles({
        slug,
        title: parsed.data.title,
        categoryName: cat.name,
        shortDescription: parsed.data.short_description,
        stitchWidth: parsed.data.stitch_width,
        stitchHeight: parsed.data.stitch_height,
        difficulty: parsed.data.difficulty,
        fabricRecommendation: parsed.data.fabric_recommendation,
        dmcColors,
      });
      const ins = db.prepare(
        `INSERT INTO product_files (product_id, display_name, file_kind, storage_key, file_size_bytes, page_count, mime_type, download_label, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const f of files) {
        ins.run(
          productId,
          f.displayName,
          f.fileKind,
          f.storageKey,
          f.fileSizeBytes,
          f.pageCount,
          f.mimeType,
          f.downloadLabel,
          f.sortOrder
        );
      }
    }

    const row = db
      .prepare(
        `SELECT p.*, c.name as category_name, c.slug as category_slug
         FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?`
      )
      .get(productId)!;
    const fileRows = db
      .prepare("SELECT * FROM product_files WHERE product_id = ? ORDER BY sort_order ASC")
      .all(productId)
      .map(mapProductFileRow);

    return NextResponse.json({ product: mapProductRow(row, fileRows) }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Admin access required." }, { status: err.message === "FORBIDDEN" ? 403 : 401 });
    }
    console.error("Create product error:", err);
    return NextResponse.json({ error: "Unable to create product." }, { status: 500 });
  }
}
