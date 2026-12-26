import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded, getDb } from "@/lib/db";
import { isStripeConfigured } from "@/lib/stripe";
import { getPrivateStorageRoot } from "@/lib/security";

function ensureSettingsTable() {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

const DEFAULTS: Record<string, string> = {
  store_name: "CrossLab",
  tagline: "Stitch Your Happiness",
  support_email: "hello@crosslab.shop",
  currency: "USD",
  announcement_enabled: "true",
  announcement_text: "Use code STITCH15 for 15% off your pattern bundle!",
  max_pdf_upload_mb: "25",
};

export async function GET() {
  try {
    await requireAdmin();
    await ensureSeeded();
    ensureSettingsTable();
    const db = getDb();
    const rows = db.prepare("SELECT key, value FROM store_settings").all();
    const settings: Record<string, string> = { ...DEFAULTS };
    for (const r of rows) {
      settings[String(r.key)] = String(r.value);
    }

    // Count private PDF files & size on disk
    const root = getPrivateStorageRoot();
    let pdfCount = 0;
    let totalBytes = 0;
    const walk = (dir: string) => {
      if (!fs.existsSync(dir)) return;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name.toLowerCase().endsWith(".pdf")) {
          pdfCount += 1;
          totalBytes += fs.statSync(full).size;
        }
      }
    };
    walk(root);

    return NextResponse.json({
      settings,
      health: {
        stripe_configured: isStripeConfigured(),
        stripe_webhook_configured: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
        private_pdf_count: pdfCount,
        private_storage_bytes: totalBytes,
        node_version: process.version,
      },
    });
  } catch (err) {
    const code = err instanceof Error && err.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Admin access required." }, { status: code });
  }
}

const updateSettingsSchema = z.object({
  store_name: z.string().trim().min(2).max(60).optional(),
  tagline: z.string().trim().max(120).optional(),
  support_email: z.string().trim().email().optional(),
  currency: z.string().trim().min(3).max(6).optional(),
  announcement_enabled: z.enum(["true", "false"]).optional(),
  announcement_text: z.string().trim().max(180).optional(),
  max_pdf_upload_mb: z.string().trim().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin();
    await ensureSeeded();
    ensureSettingsTable();
    const parsed = updateSettingsSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid settings values." }, { status: 400 });
    }
    const db = getDb();
    const upsert = db.prepare(
      "INSERT INTO store_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
    );
    for (const [k, v] of Object.entries(parsed.data)) {
      if (v !== undefined) upsert.run(k, String(v));
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to save settings." }, { status: 400 });
  }
}
