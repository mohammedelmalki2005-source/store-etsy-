import fs from "node:fs";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeeded, getDb } from "@/lib/db";
import { resolveSafeStoragePath, sanitizeFilename, verifyDownloadToken } from "@/lib/security";

export async function GET(req: NextRequest, context: { params: Promise<{ fileId: string }> }) {
  try {
    await ensureSeeded();
    const { fileId } = await context.params;
    const numericFileId = Number(fileId);
    if (!Number.isInteger(numericFileId) || numericFileId <= 0) {
      return NextResponse.json({ error: "Invalid file ID." }, { status: 400 });
    }

    const db = getDb();
    const fileRow = db.prepare("SELECT * FROM product_files WHERE id = ?").get(numericFileId);
    if (!fileRow) {
      return NextResponse.json({ error: "Pattern file not found." }, { status: 404 });
    }

    const tokenParam = req.nextUrl.searchParams.get("token");
    const orderNumberParam = req.nextUrl.searchParams.get("order");
    let authorizedOrderId: number | null = null;
    let authorizedOrderItemId: number | null = null;
    let authorizedUserId: number | null = null;

    if (tokenParam) {
      const payload = verifyDownloadToken(tokenParam);
      if (!payload || payload.fileId !== numericFileId) {
        return NextResponse.json({ error: "Download link expired or invalid." }, { status: 403 });
      }
      authorizedOrderId = payload.orderId;
      authorizedOrderItemId = payload.orderItemId;
      authorizedUserId = payload.userId;
    } else {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json(
          { error: "Authentication required to download purchased CrossLab PDFs." },
          { status: 401 }
        );
      }

      if (user.role === "admin" && req.nextUrl.searchParams.get("admin") === "1") {
        authorizedUserId = user.id;
      } else {
        // Strictly verify the user owns a PAID order containing this product
        const ownership = orderNumberParam
          ? db
              .prepare(
                `SELECT oi.id as order_item_id, o.id as order_id
                 FROM order_items oi
                 JOIN orders o ON o.id = oi.order_id
                 WHERE o.order_number = ? AND o.user_id = ? AND o.status = 'paid' AND oi.product_id = ?
                 LIMIT 1`
              )
              .get(orderNumberParam, user.id, Number(fileRow.product_id))
          : db
              .prepare(
                `SELECT oi.id as order_item_id, o.id as order_id
                 FROM order_items oi
                 JOIN orders o ON o.id = oi.order_id
                 WHERE o.user_id = ? AND o.status = 'paid' AND oi.product_id = ?
                 ORDER BY o.paid_at DESC
                 LIMIT 1`
              )
              .get(user.id, Number(fileRow.product_id));

        if (!ownership) {
          return NextResponse.json(
            { error: "You do not have a completed purchase for this pattern file." },
            { status: 403 }
          );
        }
        authorizedOrderId = Number(ownership.order_id);
        authorizedOrderItemId = Number(ownership.order_item_id);
        authorizedUserId = user.id;
      }
    }

    const safePath = resolveSafeStoragePath(String(fileRow.storage_key));
    if (!fs.existsSync(safePath)) {
      return NextResponse.json({ error: "Pattern file is temporarily unavailable." }, { status: 404 });
    }

    const fileBuffer = fs.readFileSync(safePath);

    // Log download & increment counter
    if (authorizedOrderId && authorizedOrderItemId && authorizedUserId) {
      db.prepare(
        "UPDATE order_items SET download_count = download_count + 1, last_downloaded_at = datetime('now') WHERE id = ?"
      ).run(authorizedOrderItemId);
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
      db.prepare(
        "INSERT INTO download_logs (order_id, order_item_id, product_file_id, user_id, ip_address) VALUES (?, ?, ?, ?, ?)"
      ).run(authorizedOrderId, authorizedOrderItemId, numericFileId, authorizedUserId, ip);
    }

    const downloadName = sanitizeFilename(String(fileRow.display_name || "crosslab-pattern.pdf"));
    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": String(fileRow.mime_type || "application/pdf"),
        "Content-Disposition": `attachment; filename="${downloadName}"`,
        "Content-Length": String(fileBuffer.byteLength),
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("Secure download error:", err);
    return NextResponse.json({ error: "Download failed." }, { status: 500 });
  }
}
