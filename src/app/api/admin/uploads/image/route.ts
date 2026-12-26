import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { sanitizeFilename } from "@/lib/security";

const ALLOWED_EXT = new Set([".png", ".jpg", ".jpeg", ".webp"]);

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) return NextResponse.json({ error: "No image provided." }, { status: 400 });
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "Image must be under 10 MB." }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXT.has(ext)) {
      return NextResponse.json({ error: "Only PNG, JPG, JPEG, and WEBP images are allowed." }, { status: 400 });
    }

    const fileName = `${Date.now()}-${sanitizeFilename(file.name)}`;
    const targetDir = path.resolve(process.cwd(), "public/images/uploads");
    fs.mkdirSync(targetDir, { recursive: true });
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(path.join(targetDir, fileName), buffer);

    return NextResponse.json({ url: `/images/uploads/${fileName}` }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: "Admin access required." }, { status: err.message === "FORBIDDEN" ? 403 : 401 });
    }
    return NextResponse.json({ error: "Unable to upload image." }, { status: 500 });
  }
}
