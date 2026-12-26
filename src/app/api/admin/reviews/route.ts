import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded, getDb, mapReviewRow } from "@/lib/db";

export async function GET() {
  try {
    await requireAdmin();
    await ensureSeeded();
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT r.*, p.title as product_title, p.slug as product_slug
         FROM reviews r JOIN products p ON p.id = r.product_id
         ORDER BY r.created_at DESC, r.id DESC`
      )
      .all();
    return NextResponse.json({ reviews: rows.map(mapReviewRow) });
  } catch (err) {
    const code = err instanceof Error && err.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Admin access required." }, { status: code });
  }
}

const patchSchema = z.object({
  id: z.number().int().positive(),
  is_approved: z.boolean(),
});

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin();
    await ensureSeeded();
    const parsed = patchSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    const db = getDb();
    db.prepare("UPDATE reviews SET is_approved = ? WHERE id = ?").run(
      parsed.data.is_approved ? 1 : 0,
      parsed.data.id
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to update review." }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireAdmin();
    await ensureSeeded();
    const id = Number(req.nextUrl.searchParams.get("id"));
    getDb().prepare("DELETE FROM reviews WHERE id = ?").run(id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to delete review." }, { status: 400 });
  }
}
