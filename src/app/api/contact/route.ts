import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureSeeded, getDb } from "@/lib/db";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  subject: z.string().trim().min(2).max(120),
  message: z.string().trim().min(10).max(2000),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json();
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Please fill in all fields." },
      { status: 400 }
    );
  }
  const db = getDb();
  db.prepare("INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)").run(
    parsed.data.name,
    parsed.data.email,
    parsed.data.subject,
    parsed.data.message
  );
  return NextResponse.json({
    ok: true,
    message: "Thank you for writing to CrossLab! Our stitching support team will reply within 24 hours.",
  });
}
