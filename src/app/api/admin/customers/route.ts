import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded, getDb } from "@/lib/db";

export async function GET() {
  try {
    await requireAdmin();
    await ensureSeeded();
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.role, u.preferred_aida, u.created_at,
                COUNT(DISTINCT CASE WHEN o.status = 'paid' THEN o.id END) as order_count,
                COALESCE(SUM(CASE WHEN o.status = 'paid' THEN o.total_cents ELSE 0 END), 0) as total_spent_cents
         FROM users u
         LEFT JOIN orders o ON o.user_id = u.id
         GROUP BY u.id
         ORDER BY total_spent_cents DESC, u.created_at DESC`
      )
      .all()
      .map((r) => ({
        id: Number(r.id),
        name: String(r.name),
        email: String(r.email),
        role: String(r.role),
        preferred_aida: Number(r.preferred_aida || 14),
        created_at: String(r.created_at),
        order_count: Number(r.order_count || 0),
        total_spent_cents: Number(r.total_spent_cents || 0),
      }));
    return NextResponse.json({ customers: rows });
  } catch (err) {
    const code = err instanceof Error && err.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Admin access required." }, { status: code });
  }
}

const patchUserSchema = z.object({
  id: z.number().int().positive(),
  role: z.enum(["customer", "admin"]),
});

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    await ensureSeeded();
    const parsed = patchUserSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    if (parsed.data.id === admin.id && parsed.data.role !== "admin") {
      return NextResponse.json({ error: "You cannot demote your own active admin account." }, { status: 400 });
    }
    getDb().prepare("UPDATE users SET role = ?, updated_at = datetime('now') WHERE id = ?").run(
      parsed.data.role,
      parsed.data.id
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to update customer role." }, { status: 400 });
  }
}
