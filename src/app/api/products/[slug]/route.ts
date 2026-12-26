import { NextRequest, NextResponse } from "next/server";
import { getProductBySlug, getProductReviews } from "@/lib/queries";

export async function GET(_req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const product = await getProductBySlug(slug);
  if (!product || !product.is_active) {
    return NextResponse.json({ error: "Pattern not found." }, { status: 404 });
  }
  const reviews = await getProductReviews(product.id);
  return NextResponse.json({ product, reviews });
}
