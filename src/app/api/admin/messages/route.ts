import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded, getDb } from "@/lib/db";

export async function GET() {
  try {
    await requireAdmin();
    await ensureSeeded();
    const db = getDb();
    const messages = db.prepare("SELECT * FROM contact_messages ORDER BY created_at DESC").all();
    const subscribers = db.prepare("SELECT * FROM newsletter_subscribers ORDER BY subscribed_at DESC").all();
    return NextResponse.json({ messages, subscribers });
  } catch (err) {
    const code = err instanceof Error && err.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Admin access required." }, { status: code });
  }
}

const patchMsgSchema = z.object({
  id: z.number().int().positive(),
  status: z.enum(["read", "unread", "replied"]),
});

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin();
    await ensureSeeded();
    const parsed = patchMsgSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    getDb().prepare("UPDATE contact_messages SET status = ? WHERE id = ?").run(parsed.data.status, parsed.data.id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to update message." }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireAdmin();
    await ensureSeeded();
    const id = Number(req.nextUrl.searchParams.get("id"));
    const kind = req.nextUrl.searchParams.get("kind") || "message";
    if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
    const db = getDb();
    if (kind === "subscriber") {
      db.prepare("DELETE FROM newsletter_subscribers WHERE id = ?").run(id);
    } else {
      db.prepare("DELETE FROM contact_messages WHERE id = ?").run(id);
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to delete item." }, { status: 400 });
  }
}
