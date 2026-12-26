import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded, getDb, mapProductFileRow } from "@/lib/db";
import { getPrivateStorageRoot, isPdfBuffer, resolveSafeStoragePath, sanitizeFilename } from "@/lib/security";

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    await ensureSeeded();
    const { id } = await context.params;
    const productId = Number(id);
    const db = getDb();
    const product = db.prepare("SELECT id, slug FROM products WHERE id = ?").get(productId) as
      | { id: number; slug: string }
      | undefined;
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const label = String(formData.get("label") || "Custom PDF Chart").slice(0, 80);
    const kind = String(formData.get("fileKind") || "bundle");
    const allowedKinds = ["color_chart", "bw_chart", "pattern_keeper", "guide", "bundle"];
    const safeKind = allowedKinds.includes(kind) ? kind : "bundle";

    if (!file) {
      return NextResponse.json({ error: "No PDF file provided." }, { status: 400 });
    }
    if (file.size > 25 * 1024 * 1024) {
      return NextResponse.json({ error: "PDF file must be under 25 MB." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!isPdfBuffer(buffer)) {
      return NextResponse.json(
        { error: "Uploaded file is not a valid PDF document (%PDF- header missing)." },
        { status: 400 }
      );
    }

    const safeSlug = sanitizeFilename(product.slug);
    const safeFileName = `${Date.now()}-${sanitizeFilename(file.name.endsWith(".pdf") ? file.name : `${file.name}.pdf`)}`;
    const storageKey = `${safeSlug}/${safeFileName}`;
    const fullPath = path.join(getPrivateStorageRoot(), safeSlug, safeFileName);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, buffer);

    const res = db
      .prepare(
        `INSERT INTO product_files (product_id, display_name, file_kind, storage_key, file_size_bytes, page_count, mime_type, download_label, sort_order)
         VALUES (?, ?, ?, ?, ?, 1, 'application/pdf', ?, 9)`
      )
      .run(productId, sanitizeFilename(file.name), safeKind, storageKey, buffer.byteLength, label);

    const created = db.prepare("SELECT * FROM product_files WHERE id = ?").get(Number(res.lastInsertRowid))!;
    return NextResponse.json({ file: mapProductFileRow(created) }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Admin access required." }, { status: err.message === "FORBIDDEN" ? 403 : 401 });
    }
    console.error("PDF upload error:", err);
    return NextResponse.json({ error: "Unable to upload PDF." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireAdmin();
    await ensureSeeded();
    const fileId = Number(req.nextUrl.searchParams.get("fileId"));
    if (!fileId) return NextResponse.json({ error: "Missing fileId." }, { status: 400 });
    const db = getDb();
    const row = db.prepare("SELECT * FROM product_files WHERE id = ?").get(fileId);
    if (!row) return NextResponse.json({ error: "File not found." }, { status: 404 });
    try {
      const fullPath = resolveSafeStoragePath(String(row.storage_key));
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    } catch {
      // Ignore missing physical file
    }
    db.prepare("DELETE FROM product_files WHERE id = ?").run(fileId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Admin access required." }, { status: err.message === "FORBIDDEN" ? 403 : 401 });
    }
    return NextResponse.json({ error: "Unable to delete file." }, { status: 500 });
  }
}
