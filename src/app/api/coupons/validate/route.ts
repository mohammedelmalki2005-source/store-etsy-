import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureSeeded } from "@/lib/db";
import { validateCouponCode } from "@/lib/queries";

const schema = z.object({
  code: z.string().trim().min(1),
  subtotalCents: z.number().int().min(0),
});

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ valid: false, message: "Enter a valid coupon code.", discountCents: 0, code: null }, { status: 400 });
  }
  const result = validateCouponCode(parsed.data.code, parsed.data.subtotalCents);
  return NextResponse.json(result, { status: result.valid ? 200 : 400 });
}
