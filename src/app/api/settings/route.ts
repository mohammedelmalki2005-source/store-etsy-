import { NextResponse } from "next/server";
import { ensureSeeded, getDb } from "@/lib/db";

const DEFAULTS = {
  store_name: "CrossLab",
  tagline: "Stitch Your Happiness",
  support_email: "hello@crosslab.shop",
  announcement_enabled: "true",
  announcement_text: "Use code STITCH15 for 15% off your pattern bundle!",
};

export async function GET() {
  try {
    await ensureSeeded();
    const db = getDb();
    db.exec(`
      CREATE TABLE IF NOT EXISTS store_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);
    const rows = db.prepare("SELECT key, value FROM store_settings").all();
    const out: Record<string, string> = { ...DEFAULTS };
    for (const r of rows) {
      const k = String(r.key);
      if (k in DEFAULTS) out[k] = String(r.value);
    }
    return NextResponse.json({ settings: out });
  } catch {
    return NextResponse.json({ settings: DEFAULTS });
  }
}
