import Link from "next/link";
import {
  ArrowRight,
  CloudDownload,
  Gem,
  Headphones,
  Heart,
  Sparkles,
  Star,
  Tag,
} from "lucide-react";
import { getCategories, getFeaturedReviews, getProducts } from "@/lib/queries";
import { ProductCard } from "@/components/ProductCard";
import { NewsletterBanner } from "@/components/NewsletterBanner";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categories, featuredData, bestSellerData, newArrivalData, reviews] = await Promise.all([
    getCategories(),
    getProducts({ featured: true, limit: 5, sort: "popular" }),
    getProducts({ bestseller: true, limit: 4, sort: "popular" }),
    getProducts({ newArrival: true, limit: 4, sort: "newest" }),
    getFeaturedReviews(6),
  ]);

  const featured = featuredData.products;
  const bestSellers = bestSellerData.products;
  const newArrivals = newArrivalData.products;

  return (
    <div className="space-y-12 pb-6 sm:space-y-14">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#efe2d5] bg-[#f7efe6]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-6 lg:grid-cols-12">
          {/* Left Copy Column */}
          <div className="relative z-10 px-4 py-12 sm:px-6 lg:col-span-5 lg:py-16 lg:pr-0 animate-fade-up">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e6c9c2] bg-white/80 px-3.5 py-1 text-xs font-semibold text-[#4e161e] shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-[#dc4c5e]" />
              Instant Digital PDF Patterns
            </span>
            <h1 className="mt-4 font-serif text-4xl font-bold leading-[1.1] tracking-tight text-[#2b1416] sm:text-5xl lg:text-[52px]">
              Discover Beautiful
              <br />
              Cross Stitch Patterns
            </h1>
            <p className="mt-3.5 flex items-center gap-2 text-base text-[#5c4341] sm:text-lg">
              Create something special, one stitch at a time
              <Heart className="h-4 w-4 shrink-0 text-[#dc4c5e]" />
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/patterns"
                className="inline-flex items-center gap-2 rounded-full bg-[#dc4c5e] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(220,76,94,0.28)] transition hover:bg-[#c2394b] hover:shadow-[0_10px_24px_rgba(220,76,94,0.35)] active:scale-95"
              >
                Shop Now
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/collections"
                className="inline-flex items-center gap-2 rounded-full border border-[#4e161e]/20 bg-white/85 px-6 py-3.5 text-sm font-semibold text-[#4e161e] transition hover:border-[#4e161e]/40 hover:bg-white"
              >
                Explore Collections
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#6b4f4d]">
              <span className="inline-flex items-center gap-1.5">
                <Star className="h-3.5 w-3.5 fill-[#e5a433] text-[#e5a433]" />
                4.9/5 from 5,400+ stitchers
              </span>
              <span>Color &amp; B&amp;W PDFs included</span>
            </div>
          </div>

          {/* Right Cottage Hoop Artwork */}
          <div className="relative lg:col-span-7">
            <div className="relative h-[260px] w-full overflow-hidden sm:h-[340px] lg:h-[395px]">
              <img
                src="/images/hero-right.jpg"
                alt="Cozy cottage cross-stitch artwork in wooden embroidery hoop with thread spools"
                className="h-full w-full object-cover object-center"
              />
              {/* Soft edge blend into left cream linen */}
              <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-24 bg-gradient-to-r from-[#f7efe6] to-transparent lg:block" />
            </div>
          </div>
        </div>
      </section>

      {/* 2. CATEGORIES ROW (8 Required Categories) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {categories.slice(0, 8).map((cat) => (
            <Link
              key={cat.id}
              href={`/patterns?category=${cat.slug}`}
              className="group flex flex-col items-center rounded-2xl border border-[#ece0d3] bg-[#fffdfb] px-2 py-3.5 text-center shadow-[0_2px_8px_rgba(78,22,30,0.03)] transition-all duration-200 hover:-translate-y-1 hover:border-[#dc4c5e]/50 hover:shadow-[0_10px_22px_rgba(78,22,30,0.08)]"
            >
              <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl bg-[#fdf7f1] sm:h-16 sm:w-16">
                <img
                  src={cat.image_url || "/images/categories/love.jpg"}
                  alt={`${cat.name} cross stitch patterns`}
                  className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-110"
                />
              </div>
              <span className="mt-2 text-xs font-semibold text-[#2b1416] transition group-hover:text-[#dc4c5e] sm:text-[13px]">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. FEATURED PATTERNS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
          <div className="hidden w-28 sm:block" />
          <div className="flex items-center gap-3 text-center">
            <Heart className="h-4 w-4 fill-[#dc4c5e] text-[#dc4c5e]" />
            <h2 className="font-serif text-3xl font-bold text-[#2b1416] sm:text-[34px]">
              Featured Patterns
            </h2>
            <Heart className="h-4 w-4 fill-[#dc4c5e] text-[#dc4c5e]" />
          </div>
          <Link
            href="/patterns?featured=1"
            className="inline-flex w-28 items-center justify-end gap-1 text-sm font-semibold text-[#4e161e] transition hover:text-[#dc4c5e]"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 4. TRUST BADGES STRIP (Matching Reference) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 divide-y divide-[#efd6d8] rounded-3xl border border-[#f2d8da] bg-[#fdf0f1] px-4 py-5 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {[
            {
              icon: CloudDownload,
              color: "text-[#4e161e]",
              title: "Instant Download",
              desc: "Get your PDFs immediately after checkout",
            },
            {
              icon: Gem,
              color: "text-[#d59326]",
              title: "High Quality",
              desc: "Crisp color & B&W symbol charts",
            },
            {
              icon: Heart,
              color: "text-[#dc4c5e]",
              title: "Beginner Friendly",
              desc: "Easy-to-follow DMC lists & guides",
            },
            {
              icon: Headphones,
              color: "text-[#4e161e]",
              title: "24/7 Support",
              desc: "We're always here to help you stitch",
            },
          ].map((item) => (
            <div key={item.title} className="flex items-center justify-center gap-3.5 px-5 py-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white shadow-xs">
                <item.icon className={`h-6 w-6 ${item.color}`} strokeWidth={1.8} />
              </div>
              <div>
                <div className="text-sm font-bold text-[#2b1416]">{item.title}</div>
                <div className="text-xs text-[#745b59]">{item.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. BEST SELLERS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#dc4c5e]">
              Stitcher Favorites
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold text-[#2b1416]">
              Best Sellers
            </h2>
          </div>
          <Link
            href="/patterns?sort=popular"
            className="inline-flex items-center gap-1 rounded-full border border-[#e6d6c6] bg-white px-4 py-2 text-xs font-semibold text-[#4e161e] transition hover:border-[#dc4c5e] hover:text-[#dc4c5e]"
          >
            Shop Best Sellers
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {bestSellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 6. SPECIAL OFFERS PROMO BANNER */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-[#4e161e] text-[#fdf9f4] shadow-[0_18px_42px_rgba(78,22,30,0.18)]">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="p-8 sm:p-12 lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dc4c5e] px-3.5 py-1 text-xs font-bold tracking-wide text-white">
                <Tag className="h-3.5 w-3.5" />
                Special Seasonal Offer
              </span>
              <h2 className="mt-4 font-serif text-3xl font-bold leading-tight sm:text-4xl">
                Build Your Cozy Pattern Bundle &amp; Save 15%
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#f2e2dc] sm:text-base">
                Mix and match any Christmas, Botanical, Cottage, or Woodland PDF patterns. Every
                purchase includes 4 downloadable formats: Color Chart, B&amp;W Chart, Pattern Keeper
                tablet PDF, and a DMC Floss Checklist.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <Link
                  href="/patterns?sale=1"
                  className="inline-flex items-center gap-2 rounded-full bg-[#dc4c5e] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#c2394b]"
                >
                  Browse Special Offers
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <div className="rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs">
                  Use code{" "}
                  <span className="font-mono font-bold tracking-wider text-[#ffd4da]">
                    STITCH15
                  </span>{" "}
                  at checkout
                </div>
              </div>
            </div>
            <div className="relative h-64 overflow-hidden lg:col-span-5 lg:h-full">
              <img
                src="/images/hoop-flatlay.jpg"
                alt="CrossLab embroidery hoop flatlay with DMC threads and brass stork scissors"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#4e161e] via-[#4e161e]/25 to-transparent lg:via-transparent" />
            </div>
          </div>
        </div>
      </section>

      {/* 7. NEW ARRIVALS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#dc4c5e]">
              Fresh Off the Hoop
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold text-[#2b1416]">
              New Arrivals
            </h2>
          </div>
          <Link
            href="/patterns?new=1"
            className="inline-flex items-center gap-1 rounded-full border border-[#e6d6c6] bg-white px-4 py-2 text-xs font-semibold text-[#4e161e] transition hover:border-[#dc4c5e] hover:text-[#dc4c5e]"
          >
            See All New
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 8. CUSTOMER REVIEWS */}
      <section className="border-y border-[#efe2d5] bg-[#f8f1e9] py-12 aida-pattern">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto mb-8 max-w-xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-[#dc4c5e]">
              Loved Worldwide
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold text-[#2b1416]">
              What Our Stitchers Say
            </h2>
            <p className="mt-2 text-sm text-[#6b4f4d]">
              Real reviews from verified CrossLab PDF pattern makers.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="flex flex-col rounded-2xl border border-[#e6d6c6] bg-[#fffdfb] p-5 shadow-[0_4px_14px_rgba(78,22,30,0.04)]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center text-[#e5a433]">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <span className="rounded-full bg-[#fbe6e8] px-2.5 py-0.5 text-[10px] font-bold text-[#4e161e]">
                    Verified Download
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-bold text-[#2b1416]">{rev.title}</h3>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[#6b4f4d]">
                  &ldquo;{rev.body}&rdquo;
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-[#f3e8dd] pt-3 text-xs">
                  <span className="font-semibold text-[#2b1416]">{rev.author_name}</span>
                  {rev.product_slug && (
                    <Link
                      href={`/patterns/${rev.product_slug}`}
                      className="text-[#dc4c5e] hover:underline"
                    >
                      {rev.product_title}
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. NEWSLETTER BANNER */}
      <NewsletterBanner />
    </div>
  );
}
