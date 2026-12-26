"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  FileDown,
  FileText,
  Grid3x3,
  Heart,
  Ruler,
  ShieldCheck,
  ShoppingCart,
  Star,
  Tablet,
  Zap,
} from "lucide-react";
import type { Product, Review } from "@/lib/types";
import { calculateAidaSize } from "@/lib/aida";
import { formatDate, formatFileSize, formatPrice } from "@/lib/format";
import { useStore } from "./StoreProvider";
import { ProductCard } from "./ProductCard";

interface Props {
  product: Product;
  initialReviews: Review[];
  relatedProducts: Product[];
}

export function ProductDetailClient({ product, initialReviews, relatedProducts }: Props) {
  const router = useRouter();
  const { user, wishlistIds, toggleWishlist, addToCart, showToast } = useStore();
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedAida, setSelectedAida] = useState<14 | 16 | 18>(14);
  const [copiedDmc, setCopiedDmc] = useState(false);
  const [reviews, setReviews] = useState(initialReviews);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    author_name: user?.name || "",
    rating: 5,
    title: "",
    body: "",
  });

  const isWished = wishlistIds.includes(product.id);
  const aidaStats = useMemo(
    () => calculateAidaSize(product.stitch_width, product.stitch_height, selectedAida),
    [product.stitch_width, product.stitch_height, selectedAida]
  );

  const hasDiscount =
    product.compare_at_price_cents != null && product.compare_at_price_cents > product.price_cents;

  const gallerySlides = [
    ...product.images,
    {
      url: "__chart_preview__",
      alt: `${product.title} PDF color symbol chart preview`,
      caption: "Interactive preview of the included Color Symbol PDF chart",
    },
  ];

  const handleCopyDmc = async () => {
    const text = [
      `CrossLab DMC Floss List — ${product.title}`,
      ...product.dmc_colors.map(
        (c) => `DMC ${c.code} (${c.name}) — ${c.skeins} skein${c.skeins > 1 ? "s" : ""} [${c.symbol}]`
      ),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedDmc(true);
      showToast("DMC thread list copied to clipboard!");
      window.setTimeout(() => setCopiedDmc(false), 2000);
    } catch {
      showToast("Select and copy the table below.", "info");
    }
  };

  const handleBuyNow = async () => {
    const ok = await addToCart(product.id, true);
    if (ok) {
      router.push("/checkout");
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/products/${product.slug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating: reviewForm.rating,
          title: reviewForm.title,
          body: reviewForm.body,
          author_name: user?.name || reviewForm.author_name || "Happy Stitcher",
        }),
      });
      const data = (await res.json()) as { review?: Review; error?: string };
      if (res.ok && data.review) {
        setReviews((prev) => [data.review!, ...prev]);
        setReviewForm({ author_name: user?.name || "", rating: 5, title: "", body: "" });
        showToast("Thank you for sharing your review!");
      } else {
        showToast(data.error || "Unable to submit review.", "error");
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  const activeSlide = gallerySlides[selectedImage] || gallerySlides[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Breadcrumb */}
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs font-medium text-[#745b59]">
        <Link href="/" className="hover:text-[#dc4c5e]">Home</Link>
        <span>/</span>
        <Link href="/patterns" className="hover:text-[#dc4c5e]">Patterns</Link>
        {product.category_slug && (
          <>
            <span>/</span>
            <Link href={`/patterns?category=${product.category_slug}`} className="hover:text-[#dc4c5e]">
              {product.category_name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-[#2b1416]">{product.title}</span>
      </nav>

      {/* Main Two-Column Showcase */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left Gallery */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-4 shadow-[0_8px_28px_rgba(78,22,30,0.06)]">
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-[#faf6f1]">
              {activeSlide?.url === "__chart_preview__" ? (
                <div className="flex h-full flex-col justify-between bg-[#fdf9f4] p-6">
                  <div className="flex items-center justify-between border-b border-[#e6d6c6] pb-3">
                    <div>
                      <div className="font-serif text-lg font-bold text-[#4e161e]">
                        Color Symbol Chart Preview
                      </div>
                      <div className="text-xs text-[#745b59]">
                        10×10 bold grid • Crisp symbols • {product.dmc_colors.length} DMC shades
                      </div>
                    </div>
                    <span className="rounded-full bg-[#dc4c5e] px-2.5 py-0.5 text-[10px] font-bold text-white">
                      SAMPLE
                    </span>
                  </div>
                  {/* Real color-coded stitch grid visual */}
                  <div className="mx-auto my-auto grid w-64 grid-cols-12 gap-0.5 rounded-lg border-2 border-[#4e161e]/60 bg-white p-1 shadow-inner sm:w-72">
                    {Array.from({ length: 144 }).map((_, idx) => {
                      const r = Math.floor(idx / 12);
                      const c = idx % 12;
                      const dist = Math.hypot(c - 5.5, r - 5.5);
                      const show = dist < 4.7 && dist > 1.3;
                      const colorObj =
                        product.dmc_colors[(r + c) % Math.max(1, product.dmc_colors.length)];
                      return (
                        <div
                          key={idx}
                          className="flex aspect-square items-center justify-center rounded-[1px] text-[8px] font-bold"
                          style={{
                            backgroundColor: show ? colorObj?.hex || "#dc4c5e" : "#fcf9f5",
                            color: show ? "#fff" : "transparent",
                            borderRight: (c + 1) % 6 === 0 ? "1.5px solid #4e161e80" : undefined,
                            borderBottom: (r + 1) % 6 === 0 ? "1.5px solid #4e161e80" : undefined,
                          }}
                        >
                          {show ? colorObj?.symbol || "X" : ""}
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 pt-2 text-[10px] text-[#745b59]">
                    {product.dmc_colors.slice(0, 5).map((c) => (
                      <span key={c.code} className="inline-flex items-center gap-1 rounded-md border border-[#e6d6c6] bg-white px-2 py-0.5">
                        <span
                          className="h-2.5 w-2.5 rounded-xs"
                          style={{ backgroundColor: c.hex }}
                        />
                        {c.symbol}: DMC {c.code}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <img
                  src={activeSlide?.url}
                  alt={activeSlide?.alt || product.title}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            {activeSlide?.caption && (
              <p className="mt-2.5 text-center text-xs text-[#745b59]">{activeSlide.caption}</p>
            )}
          </div>

          {/* Thumbnails */}
          <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
            {gallerySlides.map((slide, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedImage(idx)}
                className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                  selectedImage === idx
                    ? "border-[#dc4c5e] shadow-sm"
                    : "border-[#ece0d3] opacity-75 hover:opacity-100"
                }`}
              >
                {slide.url === "__chart_preview__" ? (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-[#f5ece2] text-[#4e161e]">
                    <Grid3x3 className="h-6 w-6" />
                    <span className="mt-1 text-[9px] font-bold">PDF Chart</span>
                  </div>
                ) : (
                  <img src={slide.url} alt={slide.alt} className="h-full w-full object-cover" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Right Details & Actions */}
        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/patterns?category=${product.category_slug}`}
              className="rounded-full bg-[#fbe6e8] px-3 py-1 text-xs font-bold text-[#4e161e] hover:bg-[#f6cfd3]"
            >
              {product.category_name}
            </Link>
            <span className="rounded-full border border-[#e6d6c6] bg-white px-3 py-1 text-xs font-semibold text-[#5c4341]">
              {product.difficulty}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#eef6f1] px-3 py-1 text-xs font-semibold text-[#2e6346]">
              <FileDown className="h-3.5 w-3.5" />
              Instant PDF Download
            </span>
          </div>

          <h1 className="mt-3 font-serif text-3xl font-bold leading-tight text-[#2b1416] sm:text-4xl">
            {product.title}
          </h1>

          {/* Rating & Sales */}
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <div className="flex items-center gap-1 text-[#e5a433]">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star key={i} className="h-4 w-4 fill-current" />
              ))}
              <span className="ml-1 font-bold text-[#2b1416]">{product.rating_avg.toFixed(1)}</span>
            </div>
            <a href="#reviews" className="text-[#745b59] hover:text-[#dc4c5e] hover:underline">
              {product.review_count.toLocaleString()} reviews
            </a>
            <span className="text-[#d9c5b4]">•</span>
            <span className="text-[#745b59]">{product.sales_count.toLocaleString()} downloads</span>
          </div>

          {/* Price */}
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-[#2b1416]">
              {formatPrice(product.price_cents)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-lg text-[#9c827e] line-through">
                  {formatPrice(product.compare_at_price_cents!)}
                </span>
                <span className="rounded-full bg-[#dc4c5e] px-2.5 py-0.5 text-xs font-bold text-white">
                  Save {formatPrice(product.compare_at_price_cents! - product.price_cents)}
                </span>
              </>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#5c4341] sm:text-base">
            {product.short_description}
          </p>

          {/* Action Buttons */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => void addToCart(product.id)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#dc4c5e] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(220,76,94,0.28)] transition hover:bg-[#c2394b] active:scale-[0.98]"
            >
              <ShoppingCart className="h-4 w-4" />
              Add to Cart
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#4e161e] px-6 py-3.5 text-sm font-semibold text-[#fdf9f4] transition hover:bg-[#360e14] active:scale-[0.98]"
            >
              <Zap className="h-4 w-4" />
              Buy Now &amp; Download
            </button>
            <button
              type="button"
              onClick={() => void toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border px-4 transition sm:w-12 sm:px-0 ${
                isWished
                  ? "border-[#dc4c5e] bg-[#fbe6e8] text-[#dc4c5e]"
                  : "border-[#e6d6c6] bg-white text-[#4e161e] hover:border-[#dc4c5e]"
              }`}
            >
              <Heart className="h-5 w-5" fill={isWished ? "currentColor" : "none"} />
            </button>
          </div>

          {/* Quick Spec Grid */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-[#ece0d3] bg-[#f8f1e9] p-3 text-center">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#745b59]">
                Stitch Count
              </div>
              <div className="mt-1 text-sm font-bold text-[#2b1416]">
                {product.stitch_width} × {product.stitch_height}
              </div>
            </div>
            <div className="rounded-2xl border border-[#ece0d3] bg-[#f8f1e9] p-3 text-center">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#745b59]">
                DMC Colors
              </div>
              <div className="mt-1 text-sm font-bold text-[#2b1416]">
                {product.dmc_colors.length} shades
              </div>
            </div>
            <div className="rounded-2xl border border-[#ece0d3] bg-[#f8f1e9] p-3 text-center">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#745b59]">
                Skill Level
              </div>
              <div className="mt-1 text-sm font-bold text-[#2b1416]">{product.difficulty}</div>
            </div>
            <div className="rounded-2xl border border-[#ece0d3] bg-[#f8f1e9] p-3 text-center">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#745b59]">
                PDF Files
              </div>
              <div className="mt-1 text-sm font-bold text-[#2b1416]">
                {product.files?.length || 4} included
              </div>
            </div>
          </div>

          {/* Interactive Aida 14 / 16 / 18 Size Calculator */}
          <div className="mt-6 rounded-2xl border border-[#ece0d3] bg-[#fffdfb] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-serif text-lg font-bold text-[#2b1416]">
                <Ruler className="h-4 w-4 text-[#dc4c5e]" />
                Aida 14, 16 &amp; 18 Size Guide
              </div>
              <div className="inline-flex rounded-full border border-[#e6d6c6] bg-[#f5ece2] p-0.5">
                {([14, 16, 18] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setSelectedAida(cnt)}
                    className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                      selectedAida === cnt
                        ? "bg-[#4e161e] text-white shadow-xs"
                        : "text-[#4e161e] hover:bg-white/60"
                    }`}
                  >
                    {cnt} ct
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
              <div className="rounded-xl bg-[#fdf9f4] p-3">
                <div className="text-xs text-[#745b59]">Finished Design</div>
                <div className="mt-0.5 font-bold text-[#2b1416]">
                  {aidaStats.widthInches}&quot; × {aidaStats.heightInches}&quot;
                </div>
                <div className="text-xs text-[#745b59]">
                  {aidaStats.widthCm} × {aidaStats.heightCm} cm
                </div>
              </div>
              <div className="rounded-xl bg-[#fdf9f4] p-3">
                <div className="text-xs text-[#745b59]">Cut Fabric (2&quot; margin)</div>
                <div className="mt-0.5 font-bold text-[#2b1416]">
                  {aidaStats.cutWidthInches}&quot; × {aidaStats.cutHeightInches}&quot;
                </div>
                <div className="text-xs text-[#745b59]">
                  {aidaStats.cutWidthCm} × {aidaStats.cutHeightCm} cm
                </div>
              </div>
              <div className="rounded-xl bg-[#fdf9f4] p-3">
                <div className="text-xs text-[#745b59]">Suggested Hoop</div>
                <div className="mt-0.5 font-bold text-[#2b1416]">{aidaStats.recommendedHoop}</div>
                <div className="text-xs text-[#745b59]">{aidaStats.strands}</div>
              </div>
            </div>
          </div>

          {/* Included Files */}
          <div className="mt-6 rounded-2xl border border-[#ece0d3] bg-[#fffdfb] p-5">
            <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-[#2b1416]">
              <FileText className="h-4 w-4 text-[#dc4c5e]" />
              What&apos;s Included in Your Instant Download
            </h2>
            <ul className="mt-3 space-y-2">
              {(product.files && product.files.length > 0
                ? product.files
                : [
                    { id: 1, download_label: "Color Symbol Chart", file_kind: "color_chart", page_count: 3, file_size_bytes: 28000 },
                    { id: 2, download_label: "Black & White Print Chart", file_kind: "bw_chart", page_count: 3, file_size_bytes: 25000 },
                    { id: 3, download_label: "Pattern Keeper / Tablet PDF", file_kind: "pattern_keeper", page_count: 1, file_size_bytes: 18000 },
                    { id: 4, download_label: "DMC Floss List & Stitching Guide", file_kind: "guide", page_count: 1, file_size_bytes: 12000 },
                  ]
              ).map((f) => (
                <li
                  key={f.id}
                  className="flex items-center justify-between rounded-xl border border-[#f2e6da] bg-[#fdf9f4] px-3.5 py-2.5 text-sm"
                >
                  <span className="flex items-center gap-2.5 font-medium text-[#2b1416]">
                    {f.file_kind === "pattern_keeper" ? (
                      <Tablet className="h-4 w-4 text-[#4e161e]" />
                    ) : (
                      <FileDown className="h-4 w-4 text-[#dc4c5e]" />
                    )}
                    {f.download_label}
                  </span>
                  <span className="text-xs text-[#745b59]">
                    PDF • {f.page_count}p • {formatFileSize(f.file_size_bytes)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-[#6b4f4d]">
              <ShieldCheck className="h-4 w-4 text-[#5b9071]" />
              This is a digital PDF pattern — no physical kit or fabric is shipped. Protected lifetime access in your account.
            </p>
          </div>
        </div>
      </div>

      {/* Description & DMC Color List */}
      <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 sm:p-8 lg:col-span-6">
          <h2 className="font-serif text-2xl font-bold text-[#2b1416]">About This Pattern</h2>
          <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#5c4341] sm:text-base">
            {product.description.split("\n\n").map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>
          <div className="mt-6 border-t border-[#f2e6da] pt-4 text-xs text-[#745b59]">
            <strong className="text-[#2b1416]">Recommended Fabric:</strong>{" "}
            {product.fabric_recommendation}
          </div>
        </div>

        <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 sm:p-8 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-2xl font-bold text-[#2b1416]">
              DMC Color List ({product.dmc_colors.length})
            </h2>
            <button
              type="button"
              onClick={handleCopyDmc}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e6d6c6] bg-[#fdf9f4] px-3.5 py-1.5 text-xs font-semibold text-[#4e161e] hover:border-[#dc4c5e]"
            >
              {copiedDmc ? <Check className="h-3.5 w-3.5 text-[#5b9071]" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedDmc ? "Copied!" : "Copy list"}
            </button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#e6d6c6] text-xs uppercase tracking-wider text-[#745b59]">
                  <th className="pb-2">Sym</th>
                  <th className="pb-2">Color</th>
                  <th className="pb-2">DMC #</th>
                  <th className="pb-2">Thread Name</th>
                  <th className="pb-2 text-right">Skeins</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f3e8dd]">
                {product.dmc_colors.map((c) => (
                  <tr key={c.code}>
                    <td className="py-2.5 font-mono text-xs font-bold text-[#4e161e]">{c.symbol}</td>
                    <td className="py-2.5">
                      <span
                        className="inline-block h-5 w-8 rounded-md border border-[#2b1416]/15 shadow-xs"
                        style={{ backgroundColor: c.hex }}
                      />
                    </td>
                    <td className="py-2.5 font-semibold text-[#2b1416]">DMC {c.code}</td>
                    <td className="py-2.5 text-[#5c4341]">{c.name}</td>
                    <td className="py-2.5 text-right text-[#745b59]">{c.skeins}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section id="reviews" className="mt-14 scroll-mt-24">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="font-serif text-2xl font-bold text-[#2b1416]">
              Customer Reviews ({reviews.length})
            </h2>
            <div className="mt-4 space-y-4">
              {reviews.length === 0 ? (
                <p className="rounded-2xl border border-[#ece0d3] bg-[#fffdfb] p-6 text-sm text-[#745b59]">
                  Be the first stitcher to review {product.title}!
                </p>
              ) : (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-2xl border border-[#ece0d3] bg-[#fffdfb] p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="flex text-[#e5a433]">
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                          ))}
                        </div>
                        <span className="text-sm font-bold text-[#2b1416]">{rev.title}</span>
                      </div>
                      <span className="text-xs text-[#8f7470]">{formatDate(rev.created_at)}</span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#5c4341]">{rev.body}</p>
                    <div className="mt-3 flex items-center gap-2 text-xs">
                      <span className="font-semibold text-[#2b1416]">{rev.author_name}</span>
                      {rev.is_verified_purchase && (
                        <span className="rounded-full bg-[#fbe6e8] px-2 py-0.5 text-[10px] font-bold text-[#4e161e]">
                          Verified Buyer
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={handleReviewSubmit}
              className="rounded-3xl border border-[#ece0d3] bg-[#f8f1e9] p-6"
            >
              <h3 className="font-serif text-xl font-bold text-[#2b1416]">Write a Review</h3>
              <p className="mt-1 text-xs text-[#745b59]">
                Share how your stitching turned out with fellow makers.
              </p>

              <div className="mt-4 space-y-3">
                {!user && (
                  <input
                    required
                    type="text"
                    value={reviewForm.author_name}
                    onChange={(e) => setReviewForm({ ...reviewForm, author_name: e.target.value })}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-[#e3cfbe] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e]"
                  />
                )}
                <div>
                  <label className="text-xs font-semibold text-[#4e161e]">Rating</label>
                  <div className="mt-1 flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setReviewForm({ ...reviewForm, rating: n })}
                        className="p-0.5"
                      >
                        <Star
                          className={`h-6 w-6 ${
                            n <= reviewForm.rating
                              ? "fill-[#e5a433] text-[#e5a433]"
                              : "text-[#d6c1b0]"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  required
                  type="text"
                  value={reviewForm.title}
                  onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                  placeholder="Headline (e.g., Crisp chart & lovely colors!)"
                  className="w-full rounded-xl border border-[#e3cfbe] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e]"
                />
                <textarea
                  required
                  rows={3}
                  value={reviewForm.body}
                  onChange={(e) => setReviewForm({ ...reviewForm, body: e.target.value })}
                  placeholder="Tell others about stitching this pattern..."
                  className="w-full rounded-xl border border-[#e3cfbe] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e]"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full rounded-full bg-[#4e161e] py-3 text-sm font-semibold text-white transition hover:bg-[#360e14] disabled:opacity-60"
                >
                  {submittingReview ? "Publishing..." : "Submit Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 font-serif text-2xl font-bold text-[#2b1416] sm:text-3xl">
            You Might Also Love
          </h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
