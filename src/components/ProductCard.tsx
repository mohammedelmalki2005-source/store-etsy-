"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Heart, ShoppingCart, Star } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatCompactCount, formatPrice } from "@/lib/format";
import { useStore } from "./StoreProvider";

export function ProductCard({ product }: { product: Product }) {
  const { wishlistIds, toggleWishlist, addToCart, cartItems } = useStore();
  const [adding, setAdding] = useState(false);

  const isWished = wishlistIds.includes(product.id);
  const inCart = cartItems.some((p) => p.id === product.id);
  const primaryImage = product.images[0]?.url || "/images/hoop-flatlay.jpg";
  const hasDiscount =
    product.compare_at_price_cents != null && product.compare_at_price_cents > product.price_cents;
  const discountPct = hasDiscount
    ? Math.round(
        ((product.compare_at_price_cents! - product.price_cents) / product.compare_at_price_cents!) * 100
      )
    : 0;

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setAdding(true);
    await addToCart(product.id);
    setAdding(false);
  };

  const handleWish = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleWishlist(product.id);
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-[#ece0d3] bg-[#fffdfb] shadow-[0_2px_10px_rgba(78,22,30,0.03)] transition-all duration-300 hover:-translate-y-1 hover:border-[#dcc3b2] hover:shadow-[0_14px_30px_rgba(78,22,30,0.09)]">
      {/* Image Frame */}
      <div className="relative aspect-square overflow-hidden bg-[#faf6f1] p-2.5">
        <Link href={`/patterns/${product.slug}`} className="block h-full w-full overflow-hidden rounded-xl bg-white">
          <img
            src={primaryImage}
            alt={product.images[0]?.alt || product.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Badges */}
        <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-1.5">
          {hasDiscount && (
            <span className="rounded-full bg-[#dc4c5e] px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-sm">
              -{discountPct}%
            </span>
          )}
          {!hasDiscount && product.is_new_arrival && (
            <span className="rounded-full bg-[#4e161e] px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-[#fdf9f4] shadow-sm">
              NEW
            </span>
          )}
        </div>

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={handleWish}
          aria-label={isWished ? "Remove from wishlist" : "Save to wishlist"}
          className={`absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border bg-white/95 shadow-sm backdrop-blur transition hover:scale-110 ${
            isWished
              ? "border-[#dc4c5e] text-[#dc4c5e]"
              : "border-[#e6d6c6] text-[#4e161e] hover:border-[#dc4c5e] hover:text-[#dc4c5e]"
          }`}
        >
          <Heart className="h-4 w-4" fill={isWished ? "currentColor" : "none"} />
        </button>
      </div>

      {/* Info Block */}
      <div className="flex flex-1 flex-col px-3.5 pb-3.5 pt-2">
        <Link
          href={`/patterns/${product.slug}`}
          className="line-clamp-1 text-[15px] font-semibold text-[#2b1416] transition hover:text-[#dc4c5e]"
        >
          {product.title}
        </Link>

        {/* Rating Row */}
        <div className="mt-1 flex items-center gap-1">
          <div className="flex items-center text-[#e5a433]">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star key={i} className="h-3.5 w-3.5 fill-current" />
            ))}
          </div>
          <span className="text-[11px] font-medium text-[#745b59]">
            ({formatCompactCount(product.review_count)})
          </span>
        </div>

        {/* Specs mini pill */}
        <div className="mt-1.5 text-[11px] text-[#8f7470]">
          {product.stitch_width}×{product.stitch_height} st • {product.difficulty}
        </div>

        {/* Price + Add to Cart */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <div className="flex items-baseline gap-1.5">
            <span className="text-base font-bold text-[#2b1416]">
              {formatPrice(product.price_cents)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-[#9c827e] line-through">
                {formatPrice(product.compare_at_price_cents!)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={adding}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
              inCart
                ? "bg-[#4e161e] text-[#fdf9f4]"
                : "bg-[#fbe6e8] text-[#4e161e] hover:bg-[#dc4c5e] hover:text-white"
            }`}
          >
            {inCart ? (
              <>
                <Check className="h-3.5 w-3.5" />
                In Cart
              </>
            ) : (
              <>
                <ShoppingCart className="h-3.5 w-3.5" />
                {adding ? "Adding..." : "Add to Cart"}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
