import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeeded, getDb, mapUserRow } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(300).optional(),
  preferred_aida: z.number().refine((v) => [14, 16, 18].includes(v)).optional(),
});

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid profile data." }, { status: 400 });
  }
  await ensureSeeded();
  const db = getDb();
  db.prepare(
    `UPDATE users
     SET name = COALESCE(?, name),
         bio = COALESCE(?, bio),
         preferred_aida = COALESCE(?, preferred_aida),
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(parsed.data.name ?? null, parsed.data.bio ?? null, parsed.data.preferred_aida ?? null, user.id);
  const updated = db.prepare("SELECT * FROM users WHERE id = ?").get(user.id)!;
  return NextResponse.json({ user: mapUserRow(updated) });
}
