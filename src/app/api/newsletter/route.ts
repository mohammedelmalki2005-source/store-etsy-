import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureSeeded, getDb } from "@/lib/db";

const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  source: z.string().max(40).optional(),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json();
  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  const db = getDb();
  db.prepare("INSERT OR IGNORE INTO newsletter_subscribers (email, source) VALUES (?, ?)").run(
    parsed.data.email.toLowerCase(),
    parsed.data.source || "homepage"
  );
  return NextResponse.json({
    ok: true,
    message: "Welcome to CrossLab! Check your inbox for code WELCOME10 (10% off your first pattern).",
  });
}
