import { NextRequest, NextResponse } from "next/server";
import { getProducts } from "@/lib/queries";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const minPrice = sp.get("minPrice");
  const maxPrice = sp.get("maxPrice");

  const data = await getProducts({
    categorySlug: sp.get("category") || undefined,
    search: sp.get("q") || undefined,
    minPriceCents: minPrice ? Math.round(Number(minPrice) * 100) : undefined,
    maxPriceCents: maxPrice ? Math.round(Number(maxPrice) * 100) : undefined,
    difficulty: sp.get("difficulty") || undefined,
    featured: sp.get("featured") === "1",
    bestseller: sp.get("bestseller") === "1",
    newArrival: sp.get("new") === "1",
    onSale: sp.get("sale") === "1",
    sort: (sp.get("sort") as "featured" | "popular" | "newest" | "price_asc" | "price_desc" | "rating") || "featured",
    page: Number(sp.get("page") || 1),
    limit: Number(sp.get("limit") || 12),
  });

  return NextResponse.json(data);
}
