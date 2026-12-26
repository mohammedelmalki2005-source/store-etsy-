import type { Metadata } from "next";
import { Suspense } from "react";
import { getCategories, getProducts } from "@/lib/queries";
import { CatalogClient } from "@/components/CatalogClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop Cross Stitch PDF Patterns",
  description:
    "Browse CrossLab's curated marketplace of instant-download cross stitch PDF patterns across Christmas, Animals, Flowers, Baby, Seasons, Love, Home, and Halloween.",
};

export default async function PatternsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);

  const [categories, initial] = await Promise.all([
    getCategories(),
    getProducts({
      categorySlug: str("category"),
      search: str("q"),
      difficulty: str("difficulty"),
      maxPriceCents: str("maxPrice") ? Math.round(Number(str("maxPrice")) * 100) : undefined,
      featured: str("featured") === "1",
      newArrival: str("new") === "1",
      onSale: str("sale") === "1",
      sort: (str("sort") as "featured" | "popular" | "newest" | "price_asc" | "price_desc" | "rating") || "featured",
      page: Number(str("page") || 1),
      limit: 12,
    }),
  ]);

  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-[#745b59]">Loading patterns...</div>}>
      <CatalogClient
        categories={categories}
        initialProducts={initial.products}
        initialTotal={initial.total}
        initialTotalPages={initial.totalPages}
        initialPage={initial.page}
      />
    </Suspense>
  );
}
