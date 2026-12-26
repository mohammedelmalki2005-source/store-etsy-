"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, FileDown, ShieldCheck, ShoppingBag, Tag, Trash2 } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { formatPrice } from "@/lib/format";

export default function CartPage() {
  const { cartItems, cartSubtotalCents, removeFromCart, showToast } = useStore();
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountCents: number;
    message: string;
  } | null>(null);
  const [validating, setValidating] = useState(false);

  const applyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setValidating(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput, subtotalCents: cartSubtotalCents }),
      });
      const data = (await res.json()) as {
        valid: boolean;
        code: string | null;
        discountCents: number;
        message: string;
      };
      if (data.valid && data.code) {
        setAppliedCoupon({
          code: data.code,
          discountCents: data.discountCents,
          message: data.message,
        });
        showToast(data.message);
      } else {
        setAppliedCoupon(null);
        showToast(data.message || "Invalid coupon.", "error");
      }
    } finally {
      setValidating(false);
    }
  };

  const discountCents = appliedCoupon?.discountCents || 0;
  const totalCents = Math.max(0, cartSubtotalCents - discountCents);

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#fbe6e8] text-[#dc4c5e]">
          <ShoppingBag className="h-9 w-9" />
        </div>
        <h1 className="mt-5 font-serif text-3xl font-bold text-[#2b1416]">
          Your Stitching Basket is Empty
        </h1>
        <p className="mt-2 text-sm text-[#745b59]">
          Explore cozy cottages, woodland animals, holiday trees &amp; floral wreaths ready for instant PDF download.
        </p>
        <Link
          href="/patterns"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#dc4c5e] px-7 py-3 text-sm font-semibold text-white hover:bg-[#c2394b]"
        >
          Browse Patterns <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-serif text-3xl font-bold text-[#2b1416] sm:text-4xl">
        Shopping Cart ({cartItems.length})
      </h1>
      <p className="mt-1 text-sm text-[#745b59]">
        All items are instant-download digital PDF pattern licenses. No shipping fee ever.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {cartItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-4 rounded-2xl border border-[#ece0d3] bg-[#fffdfb] p-4 shadow-xs"
            >
              <Link
                href={`/patterns/${item.slug}`}
                className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[#f2e6da] bg-[#faf6f1]"
              >
                <img
                  src={item.images[0]?.url || "/images/hoop-flatlay.jpg"}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
              </Link>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/patterns/${item.slug}`}
                  className="font-serif text-lg font-bold text-[#2b1416] hover:text-[#dc4c5e]"
                >
                  {item.title}
                </Link>
                <p className="mt-0.5 text-xs text-[#745b59]">
                  {item.category_name} • {item.stitch_width}×{item.stitch_height} st • {item.difficulty}
                </p>
                <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#eef6f1] px-2.5 py-0.5 text-[11px] font-semibold text-[#2e6346]">
                  <FileDown className="h-3 w-3" />
                  4 PDF files • Instant Download
                </div>
              </div>
              <div className="text-right">
                <div className="text-lg font-bold text-[#2b1416]">{formatPrice(item.price_cents)}</div>
                <button
                  type="button"
                  onClick={() => void removeFromCart(item.id)}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#9c827e] transition hover:text-[#b42336]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4">
          <div className="sticky top-28 rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 shadow-xs">
            <h2 className="font-serif text-xl font-bold text-[#2b1416]">Order Summary</h2>

            <form onSubmit={applyCoupon} className="mt-4 flex gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9c827e]" />
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Promo code (e.g. STITCH15)"
                  className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] py-2 pl-8 pr-3 text-xs font-semibold uppercase outline-none focus:border-[#dc4c5e]"
                />
              </div>
              <button
                type="submit"
                disabled={validating}
                className="rounded-xl bg-[#f5ece2] px-3.5 py-2 text-xs font-bold text-[#4e161e] hover:bg-[#eadbcb]"
              >
                Apply
              </button>
            </form>
            <p className="mt-1.5 text-[10px] text-[#8f7470]">
              Try <span className="font-mono font-semibold text-[#4e161e]">WELCOME10</span>,{" "}
              <span className="font-mono font-semibold text-[#4e161e]">STITCH15</span>, or{" "}
              <span className="font-mono font-semibold text-[#4e161e]">BUNDLE5</span>
            </p>

            <div className="mt-5 space-y-2.5 border-t border-[#f2e6da] pt-4 text-sm">
              <div className="flex justify-between text-[#5c4341]">
                <span>Subtotal</span>
                <span>{formatPrice(cartSubtotalCents)}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between font-medium text-[#2e6346]">
                  <span>Discount ({appliedCoupon.code})</span>
                  <span>-{formatPrice(discountCents)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5c4341]">
                <span>Digital Delivery</span>
                <span className="font-semibold text-[#2e6346]">FREE</span>
              </div>
              <div className="flex justify-between border-t border-[#e6d6c6] pt-3 text-base font-bold text-[#2b1416]">
                <span>Total</span>
                <span>{formatPrice(totalCents)}</span>
              </div>
            </div>

            <Link
              href={`/checkout${appliedCoupon ? `?coupon=${encodeURIComponent(appliedCoupon.code)}` : ""}`}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#dc4c5e] py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#c2394b]"
            >
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </Link>

            <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-[#745b59]">
              <ShieldCheck className="h-4 w-4 text-[#5b9071]" />
              Secure checkout • Lifetime PDF access
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
