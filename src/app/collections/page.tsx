import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCategories, getProducts } from "@/lib/queries";
import { ProductCard } from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export default async function CollectionsPage() {
  const [categories, sales] = await Promise.all([
    getCategories(),
    getProducts({ onSale: true, limit: 4 }),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-[#dc4c5e]">
          Curated Themes
        </p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-[#2b1416]">
          Pattern Collections
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#6b4f4d] sm:text-base">
          Explore our eight signature stitching worlds—every chart designed with cozy palettes,
          verified DMC threads, and instant PDF delivery.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/patterns?category=${cat.slug}`}
            className="group flex flex-col items-center rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 text-center shadow-xs transition hover:-translate-y-1 hover:border-[#dc4c5e]/50 hover:shadow-md"
          >
            <div className="h-24 w-24 overflow-hidden rounded-2xl bg-[#fdf7f1] p-2">
              <img
                src={cat.image_url || "/images/categories/love.jpg"}
                alt={cat.name}
                className="h-full w-full object-contain transition duration-300 group-hover:scale-110"
              />
            </div>
            <h2 className="mt-4 font-serif text-xl font-bold text-[#2b1416] group-hover:text-[#dc4c5e]">
              {cat.name}
            </h2>
            <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#745b59]">
              {cat.description}
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#4e161e] group-hover:text-[#dc4c5e]">
              Explore {cat.product_count ?? ""} patterns
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        ))}
      </div>

      {sales.products.length > 0 && (
        <section>
          <div className="mb-6 flex items-end justify-between">
            <h2 className="font-serif text-3xl font-bold text-[#2b1416]">Special Offer Picks</h2>
            <Link href="/patterns?sale=1" className="text-sm font-semibold text-[#dc4c5e] hover:underline">
              View all offers →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {sales.products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
