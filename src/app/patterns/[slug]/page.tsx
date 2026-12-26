import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug, getProductReviews, getProducts } from "@/lib/queries";
import { ProductDetailClient } from "@/components/ProductDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Pattern Not Found" };
  return {
    title: `${product.title} — Cross Stitch PDF Pattern`,
    description: product.short_description,
    openGraph: {
      title: `${product.title} | CrossLab`,
      description: product.short_description,
      images: product.images[0]?.url ? [product.images[0].url] : [],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product || !product.is_active) notFound();

  const [reviews, relatedData] = await Promise.all([
    getProductReviews(product.id),
    getProducts({ categorySlug: product.category_slug, limit: 5 }),
  ]);

  const related = relatedData.products.filter((p) => p.id !== product.id).slice(0, 4);
  const fallbackRelated =
    related.length < 4
      ? (await getProducts({ limit: 5, sort: "popular" })).products
          .filter((p) => p.id !== product.id && !related.some((r) => r.id === p.id))
          .slice(0, 4 - related.length)
      : [];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.short_description,
    image: product.images[0]?.url,
    brand: { "@type": "Brand", name: "CrossLab" },
    offers: {
      "@type": "Offer",
      price: (product.price_cents / 100).toFixed(2),
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: product.rating_avg,
      reviewCount: product.review_count || 1,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient
        product={product}
        initialReviews={reviews}
        relatedProducts={[...related, ...fallbackRelated]}
      />
    </>
  );
}
