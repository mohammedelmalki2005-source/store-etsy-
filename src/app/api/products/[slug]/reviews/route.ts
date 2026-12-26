import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeeded, getDb, mapReviewRow } from "@/lib/db";
import { getProductBySlug } from "@/lib/queries";

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2).max(120),
  body: z.string().trim().min(8).max(1200),
  author_name: z.string().trim().min(2).max(60).optional(),
});

export async function POST(req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  try {
    await ensureSeeded();
    const { slug } = await context.params;
    const product = await getProductBySlug(slug);
    if (!product) {
      return NextResponse.json({ error: "Pattern not found." }, { status: 404 });
    }
    const user = await getCurrentUser();
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please complete all review fields." },
        { status: 400 }
      );
    }

    const db = getDb();
    let isVerified = 0;
    if (user) {
      const purchased = db
        .prepare(
          `SELECT oi.id FROM order_items oi
           JOIN orders o ON o.id = oi.order_id
           WHERE o.user_id = ? AND oi.product_id = ? AND o.status = 'paid'
           LIMIT 1`
        )
        .get(user.id, product.id);
      if (purchased) isVerified = 1;
    }

    const authorName = user?.name || parsed.data.author_name || "Happy Stitcher";
    const res = db
      .prepare(
        `INSERT INTO reviews (product_id, user_id, author_name, rating, title, body, is_verified_purchase, is_approved)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
      )
      .run(product.id, user?.id ?? null, authorName, parsed.data.rating, parsed.data.title, parsed.data.body, isVerified);

    // Update product rating stats
    const stats = db
      .prepare(
        "SELECT AVG(rating) as avg_rating, COUNT(*) as cnt FROM reviews WHERE product_id = ? AND is_approved = 1"
      )
      .get(product.id) as { avg_rating: number; cnt: number };
    db.prepare("UPDATE products SET rating_avg = ?, review_count = ? WHERE id = ?").run(
      Number(Number(stats.avg_rating || 5).toFixed(1)),
      Math.max(product.review_count + 1, Number(stats.cnt || 1)),
      product.id
    );

    const created = db.prepare("SELECT * FROM reviews WHERE id = ?").get(Number(res.lastInsertRowid))!;
    return NextResponse.json({ review: mapReviewRow(created) }, { status: 201 });
  } catch (err) {
    console.error("Review error:", err);
    return NextResponse.json({ error: "Unable to submit review." }, { status: 500 });
  }
}
